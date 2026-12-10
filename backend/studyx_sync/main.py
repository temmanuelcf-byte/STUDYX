from __future__ import annotations
import base64
import hashlib
import json
import os
import re
import secrets
import shutil
import threading
import time
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import urlencode
import requests
from fastapi import FastAPI,Request,HTTPException
from fastapi.responses import JSONResponse,RedirectResponse,FileResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware
from .drive import GoogleDrive,SyncError,SCOPE,ROOT_ID,safe_id
from .vault import KeychainVault

HOME=Path.home()/'Library/Application Support/STUDYX Sync'
ORIGIN='http://127.0.0.1:5177'
CALLBACK='http://127.0.0.1:8766/api/studyx-sync/oauth/callback'
PREFIX='/api/studyx-sync'
COOKIE='studyx_sync_local'
WORKSPACE=re.compile(r'^(guest|[A-Za-z0-9][A-Za-z0-9_-]{0,127})$')
MESSAGES={'CONFIG_REQUIRED':'Installe le fichier JSON OAuth Google sur ce Mac.','RECONNECT_REQUIRED':'Reconnecte ton compte Google.','ACCESS_DENIED':'Google refuse l’accès. Vérifie le compte, le dossier et Drive API.','NETWORK_ERROR':'Connexion indisponible. Les documents locaux sont conservés.','KEYCHAIN_UNAVAILABLE':'Le trousseau macOS est indisponible. Autorise son accès si macOS le demande.','PDF_TOO_LARGE':'Ce PDF dépasse 100 Mo.','DOWNLOAD_FORBIDDEN':'Le téléchargement de ce PDF est interdit par son propriétaire.','INVALID_PDF':'Le fichier reçu n’est pas un PDF valide.','INCOMPLETE_SCAN':'Le parcours Drive est incomplet. Aucune suppression n’a été déduite.','FILE_CHANGED_DURING_DOWNLOAD':'Le PDF a changé pendant le téléchargement. Réessaie.','RATE_LIMITED':'Attends quelques secondes avant une nouvelle synchronisation.','SYNC_RUNNING':'Une synchronisation est déjà en cours.','OAUTH_FAILED':'La connexion Google n’a pas abouti. Réessaie.','INVALID_STATE':'Cette demande de connexion a expiré. Recommence depuis STUDYX.'}
def fail(code,status=400):raise HTTPException(status,detail={'code':code,'message':MESSAGES.get(code,'La synchronisation n’a pas pu aboutir. Réessaie.')})
def write_json(path,value):
    path=Path(path);path.parent.mkdir(parents=True,exist_ok=True,mode=0o700);tmp=path.with_suffix('.tmp');fd=os.open(tmp,os.O_WRONLY|os.O_CREAT|os.O_TRUNC,0o600)
    with os.fdopen(fd,'w') as out:json.dump(value,out,ensure_ascii=False)
    os.replace(tmp,path)
def digest(value):return hashlib.sha256(value.encode()).hexdigest()

class Manager:
    def __init__(self,home=HOME,vault=None,http=None,drive_factory=GoogleDrive):
        self.home=Path(home);self.home.mkdir(parents=True,exist_ok=True,mode=0o700);os.chmod(self.home,0o700)
        self.vault=vault or KeychainVault();self.http=http or requests.Session();self.drive_factory=drive_factory;self.guard=threading.RLock();self.jobs={};self.local_reports={};self.locks={};self.last_start={};self.stop=threading.Event()
        try:
            registry=json.loads((self.home/'workspaces.json').read_text())
            self.locks={w:threading.RLock() for w in registry if isinstance(w,str) and WORKSPACE.fullmatch(w)}
        except (OSError,ValueError,TypeError):pass
    def config(self):
        try:
            path=self.home/'google-oauth-client.json';os.chmod(path,0o600);cfg=json.loads(path.read_text())['web']
            if not cfg.get('client_id','').endswith('.apps.googleusercontent.com') or not cfg.get('client_secret') or CALLBACK not in cfg.get('redirect_uris',[]):raise ValueError()
            return cfg
        except (OSError,ValueError,KeyError,TypeError):raise SyncError('CONFIG_REQUIRED') from None
    def key(self,workspace):return digest(workspace)
    def directory(self,workspace):
        p=self.home/'workspaces'/self.key(workspace);p.mkdir(parents=True,exist_ok=True,mode=0o700);return p
    def read(self,workspace):
        path=self.directory(workspace)/'manifest.json'
        try:return json.loads(path.read_text())
        except FileNotFoundError:return {'folderId':ROOT_ID,'items':{},'history':[],'auto':True}
    def token(self,workspace):
        value=self.vault.get(self.key(workspace))
        if not value:raise SyncError('RECONNECT_REQUIRED')
        if value.get('expires',0)>time.time()+60:return value
        cfg=self.config()
        try:r=self.http.post('https://oauth2.googleapis.com/token',data={'grant_type':'refresh_token','refresh_token':value['refresh_token'],'client_id':cfg['client_id'],'client_secret':cfg['client_secret']},timeout=30)
        except requests.RequestException:raise SyncError('NETWORK_ERROR') from None
        if not r.ok:raise SyncError('RECONNECT_REQUIRED')
        data=r.json();value.update(access_token=data['access_token'],expires=time.time()+int(data.get('expires_in',3600)));self.vault.put(self.key(workspace),value);return value
    def status(self,workspace):
        try:self.config();configured=True
        except SyncError:configured=False
        try:connected=bool(self.vault.get(self.key(workspace)));keychain=True
        except RuntimeError:connected=False;keychain=False
        m=self.read(workspace)
        return {'configured':configured,'connected':connected,'keychainAvailable':keychain,'folderId':ROOT_ID,'folderName':m.get('folderName','GoodNotes'),'auto':m.get('auto',True),'lastSync':m.get('lastSync'),'lastError':m.get('lastError'),'history':m.get('history',[])[:30],'items':list(m['items'].values()),'job':self.jobs.get(workspace),'localReports':list(self.local_reports.get(workspace,{}).values())}
    def start(self,workspace,force=False):
        with self.guard:
            if self.jobs.get(workspace,{}).get('running'):return self.jobs[workspace]
            if not force and time.time()-self.last_start.get(workspace,0)<15:raise SyncError('RATE_LIMITED')
            self.last_start[workspace]=time.time();self.jobs[workspace]={'running':True,'stage':'scan','folders':0,'total':0,'done':0,'errors':[],'startedAt':time.time()}
            threading.Thread(target=self.sync,args=(workspace,),daemon=True,name='studyx-drive-sync').start();return self.jobs[workspace]
    def sync(self,workspace):
        job=self.jobs.setdefault(workspace,{'running':True,'errors':[]});lock=self.locks.setdefault(workspace,threading.RLock())
        with lock:
            try:
                token=self.token(workspace);drive=self.drive_factory(token['access_token']);folder,remote=drive.walk(ROOT_ID,lambda n:job.update(folders=n));account=token['account'];old=self.read(workspace);same=old.get('account')==account;previous=old['items'] if same else {};items={};added=changed=removed=0;job.update(stage='download',total=len(remote),done=0)
                files=self.directory(workspace)/'files';files.mkdir(exist_ok=True,mode=0o700)
                for fid,file in sorted(remote.items(),key=lambda x:('/'.join(x[1]['path']),x[1]['name'])):
                    key=digest(account+'|'+ROOT_ID+'|'+fid);before=previous.get(key);entry={'key':key,'fileId':fid,'name':file['name'],'path':file['path'],'modifiedTime':file.get('modifiedTime'),'versionKey':file['versionKey'],'remoteDeleted':False,'bytes':int(file.get('size') or 0),'cached':False}
                    try:
                        target=files/(key+'-'+file['versionKey']+'.pdf')
                        if before and before.get('versionKey')==file['versionKey'] and target.is_file():entry['bytes']=target.stat().st_size
                        else:
                            entry['bytes']=drive.download(file,target)
                            if before:changed+=1
                            else:added+=1
                        entry['cached']=True;items[key]=entry
                    except (SyncError,requests.RequestException,OSError,ValueError):
                        error={'key':key,'name':file['name'],'code':'PDF_IMPORT_FAILED'};job['errors'].append(error)
                        if before:items[key]={**before,'error':'PDF_IMPORT_FAILED','remoteDeleted':False}
                        else:items[key]={**entry,'error':'PDF_IMPORT_FAILED'}
                    job['done']+=1
                for key,before in previous.items():
                    if key not in items:
                        if not before.get('remoteDeleted'):removed+=1
                        items[key]={**before,'remoteDeleted':True}
                now=time.time();report={'at':now,'added':added,'changed':changed,'removed':removed,'errors':len(job['errors']),'total':len(remote)}
                manifest={**old,'account':account,'folderName':folder,'items':items,'lastSync':now,'lastError':None,'history':[report,*old.get('history',[])][:30]}
                write_json(self.directory(workspace)/'manifest.json',manifest);job.update(stage='complete',report=report)
            except (SyncError,RuntimeError,requests.RequestException,OSError,ValueError,KeyError) as exc:
                code=exc.code if isinstance(exc,SyncError) else 'SYNC_FAILED';job.update(stage='error',error={'code':code,'message':MESSAGES.get(code,'Synchronisation interrompue. Les documents précédents sont conservés.')})
                manifest=self.read(workspace);manifest['lastError']=job['error'];write_json(self.directory(workspace)/'manifest.json',manifest)
            finally:job['running']=False
    def background(self):
        # Only workspaces registered by a local authenticated request; no token enumeration.
        while not self.stop.wait(30):
            for workspace in list(self.locks):
                try:
                    m=self.read(workspace)
                    if m.get('auto',True) and time.time()-max(self.last_start.get(workspace,0),m.get('lastSync') or 0)>=300 and self.vault.get(self.key(workspace)):self.start(workspace)
                except (SyncError,RuntimeError,OSError):pass

def create_app(manager=None):
    manager=manager or Manager();sessions={};pending={};guard=threading.RLock()
    @asynccontextmanager
    async def lifespan(app):
        t=threading.Thread(target=manager.background,daemon=True);t.start()
        yield
        manager.stop.set();t.join(timeout=1)
    app=FastAPI(title='STUDYX Sync local',docs_url=None,redoc_url=None,openapi_url=None,lifespan=lifespan);app.state.manager=manager
    app.add_middleware(TrustedHostMiddleware,allowed_hosts=['127.0.0.1','localhost','testserver'])
    @app.exception_handler(SyncError)
    async def sync_error(request,exc):return JSONResponse({'error':{'code':exc.code,'message':MESSAGES.get(exc.code,'Synchronisation impossible. Réessaie.')}},status_code=401 if exc.code=='RECONNECT_REQUIRED' else 400)
    @app.middleware('http')
    async def boundary(request,call_next):
        callback=request.url.path==PREFIX+'/oauth/callback'
        if not callback:
            origin=request.headers.get('origin');referer=request.headers.get('referer','')
            if origin!=ORIGIN and not (origin is None and referer.startswith(ORIGIN+'/') and request.headers.get('sec-fetch-site')=='same-origin'):return JSONResponse({'error':{'code':'ORIGIN_DENIED','message':'Origine non autorisée.'}},status_code=403)
            workspace=request.headers.get('x-studyx-workspace','')
            if not WORKSPACE.fullmatch(workspace):return JSONResponse({'error':{'code':'WORKSPACE_REQUIRED','message':'Recharge ton espace STUDYX.'}},status_code=400)
            sid=request.cookies.get(COOKIE);session=sessions.get(sid)
            if not session or session['workspace']!=workspace or session['expires']<time.time():
                if request.method!='GET':return JSONResponse({'error':{'code':'SESSION_EXPIRED','message':'Recharge les paramètres de synchronisation.'}},status_code=401)
                with guard:
                    for k,v in list(sessions.items()):
                        if v['expires']<time.time():sessions.pop(k,None)
                    if len(sessions)>64:return JSONResponse({'error':{'code':'TOO_MANY_SESSIONS'}},status_code=429)
                    sid=secrets.token_urlsafe(32);session={'workspace':workspace,'csrf':secrets.token_urlsafe(32),'expires':time.time()+86400};sessions[sid]=session
                request.state.new_sid=sid
            request.state.session=session
            if request.method=='POST':
                if not secrets.compare_digest(request.headers.get('x-studyx-csrf',''),session['csrf']):return JSONResponse({'error':{'code':'CSRF_INVALID','message':'Recharge la page Sync.'}},status_code=403)
                length=request.headers.get('content-length','0')
                if not length.isdigit() or int(length)>4096:return JSONResponse({'error':{'code':'TOO_LARGE'}},status_code=413)
                chunks=[];size=0
                async for chunk in request.stream():
                    size+=len(chunk)
                    if size>4096:return JSONResponse({'error':{'code':'TOO_LARGE'}},status_code=413)
                    chunks.append(chunk)
                request._body=b''.join(chunks)
        response=await call_next(request);response.headers['Cache-Control']='no-store';response.headers['X-Content-Type-Options']='nosniff'
        if getattr(request.state,'new_sid',None):response.set_cookie(COOKIE,request.state.new_sid,httponly=True,samesite='lax',path=PREFIX,max_age=86400)
        return response
    def workspace(request):return request.state.session['workspace']
    @app.get(PREFIX+'/status')
    def status(request:Request):
        ws=workspace(request)
        with manager.guard:
            if ws not in manager.locks:
                manager.locks[ws]=threading.RLock();write_json(manager.home/'workspaces.json',list(manager.locks))
        return {**manager.status(ws),'csrfToken':request.state.session['csrf']}
    @app.post(PREFIX+'/oauth/start')
    def oauth_start(request:Request):
        cfg=manager.config();sid=request.cookies.get(COOKIE);state=secrets.token_urlsafe(40);verifier=secrets.token_urlsafe(64)
        with guard:
            for key,value in list(pending.items()):
                if value['expires']<time.time() or value['sid']==sid:pending.pop(key,None)
            pending[state]={'sid':sid,'workspace':workspace(request),'verifier':verifier,'expires':time.time()+600}
        challenge=base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip('=')
        return {'url':'https://accounts.google.com/o/oauth2/v2/auth?'+urlencode({'client_id':cfg['client_id'],'redirect_uri':CALLBACK,'response_type':'code','scope':SCOPE,'state':state,'access_type':'offline','prompt':'consent','code_challenge':challenge,'code_challenge_method':'S256'})}
    @app.get(PREFIX+'/oauth/callback')
    def oauth_callback(request:Request,state:str='',code:str='',error:str=''):
        with guard:flow=pending.pop(state,None)
        if not flow or flow['expires']<time.time() or not secrets.compare_digest(flow['sid'] or '',request.cookies.get(COOKIE,'') or ''):return RedirectResponse(ORIGIN+'/#/sync?google=invalid-state',303)
        if error or not code:return RedirectResponse(ORIGIN+'/#/sync?google=denied',303)
        try:
            cfg=manager.config();r=manager.http.post('https://oauth2.googleapis.com/token',data={'code':code,'client_id':cfg['client_id'],'client_secret':cfg['client_secret'],'redirect_uri':CALLBACK,'grant_type':'authorization_code','code_verifier':flow['verifier']},timeout=30)
            if not r.ok:raise SyncError('OAUTH_FAILED')
            data=r.json()
            if set(data.get('scope',SCOPE).split())!={SCOPE} or not data.get('refresh_token'):raise SyncError('OAUTH_FAILED')
            account=manager.drive_factory(data['access_token']).account();value={'access_token':data['access_token'],'refresh_token':data['refresh_token'],'expires':time.time()+int(data.get('expires_in',3600)),'account':account};manager.vault.put(manager.key(flow['workspace']),value)
            manager.start(flow['workspace'],force=True)
            return RedirectResponse(ORIGIN+'/#/sync?google=connected',303)
        except (SyncError,RuntimeError,requests.RequestException,KeyError,ValueError):return RedirectResponse(ORIGIN+'/#/sync?google=failed',303)
    @app.post(PREFIX+'/local-report')
    async def local_report(request:Request):
        try:data=await request.json()
        except ValueError:fail('INVALID_INPUT')
        fields={'client','libraryCount','sources','indexedSources','errors','running','lastLocalSync'}
        if not isinstance(data,dict) or set(data)!=fields or not re.fullmatch(r'[a-f0-9-]{36}',str(data.get('client',''))):fail('INVALID_INPUT')
        if any(type(data.get(k)) is not int or not 0<=data[k]<=20000 for k in ('libraryCount','sources','indexedSources','errors')) or type(data.get('running')) is not bool:fail('INVALID_INPUT')
        if data['lastLocalSync'] is not None and (type(data['lastLocalSync']) not in (int,float) or not 0<=data['lastLocalSync']<=1e15):fail('INVALID_INPUT')
        ws=workspace(request)
        with manager.guard:
            reports=manager.local_reports.setdefault(ws,{})
            for key,value in list(reports.items()):
                if value['at']<time.time()-86400:reports.pop(key,None)
            if len(reports)>=32 and data['client'] not in reports:fail('TOO_MANY_CLIENTS',429)
            reports[data['client']]={**data,'at':time.time()}
        return {'recorded':True}
    @app.post(PREFIX+'/sync')
    def sync(request:Request):return {'job':manager.start(workspace(request))}
    @app.post(PREFIX+'/settings')
    async def settings(request:Request):
        try:data=await request.json()
        except ValueError:fail('INVALID_INPUT')
        if not isinstance(data,dict) or set(data)!={'auto'} or not isinstance(data['auto'],bool):fail('INVALID_INPUT')
        ws=workspace(request);lock=manager.locks.setdefault(ws,threading.RLock())
        with lock:m=manager.read(ws);m['auto']=data['auto'];write_json(manager.directory(ws)/'manifest.json',m)
        return {'auto':data['auto']}
    @app.get(PREFIX+'/files/{key}')
    def file(request:Request,key:str):
        if not re.fullmatch(r'[a-f0-9]{64}',key):fail('INVALID_ID')
        ws=workspace(request);entry=manager.read(ws)['items'].get(key)
        if not entry or not entry.get('cached'):fail('NOT_AVAILABLE',404)
        path=manager.directory(ws)/'files'/(key+'-'+entry['versionKey']+'.pdf')
        if not path.is_file():fail('NOT_AVAILABLE',404)
        return FileResponse(path,media_type='application/pdf',filename=entry['name'],headers={'Cache-Control':'no-store'})
    @app.post(PREFIX+'/disconnect')
    def disconnect(request:Request):
        ws=workspace(request);lock=manager.locks.setdefault(ws,threading.RLock())
        with lock:
            value=manager.vault.get(manager.key(ws));revoked=True
            if value:
                try:r=manager.http.post('https://oauth2.googleapis.com/revoke',data={'token':value['refresh_token']},timeout=20);revoked=r.ok
                except requests.RequestException:revoked=False
            manager.vault.delete(manager.key(ws))
            return {'disconnected':True,'revoked':revoked}
    @app.post(PREFIX+'/forget')
    def forget(request:Request):
        ws=workspace(request)
        if manager.jobs.get(ws,{}).get('running'):fail('SYNC_RUNNING',409)
        result=disconnect(request);shutil.rmtree(manager.directory(ws),ignore_errors=False);manager.jobs.pop(ws,None);return {'forgotten':True,'revoked':result['revoked']}
    return app

app=create_app()
if __name__=='__main__':
    import uvicorn
    uvicorn.run('studyx_sync.main:app',host='127.0.0.1',port=8766,access_log=False,log_level='warning')
