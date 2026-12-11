import json,time
import pytest
from fastapi.testclient import TestClient
from studyx_sync.main import Manager,create_app,CALLBACK,PREFIX,ORIGIN
from studyx_sync.drive import SyncError,SCOPE,ROOT_ID,revision
class Vault:
 def __init__(self):self.data={}
 def get(self,k):return self.data.get(k)
 def put(self,k,v):self.data[k]=dict(v)
 def delete(self,k):self.data.pop(k,None)
class Response:
 ok=True;status_code=200
 def json(self):return {'access_token':'test-access','refresh_token':'test-refresh','scope':SCOPE,'expires_in':3600}
class Http:
 def __init__(self):self.calls=[]
 def post(self,url,**kw):self.calls.append(url);return Response()
class Drive:
 def __init__(self):self.files={};self.fail=False;self.downloads=[]
 def account(self):return 'account-test'
 def walk(self,root,on_folder):
  assert root==ROOT_ID
  if self.fail:raise SyncError('INCOMPLETE_SCAN')
  on_folder(2);return 'GoodNotes',self.files.copy()
 def download(self,file,path):self.downloads.append(file['id']);path.write_bytes(b'%PDF-1.4\nlocal test');return path.stat().st_size
@pytest.fixture
def setup(tmp_path):
 d=Drive();http=Http();v=Vault();m=Manager(tmp_path,v,http,lambda token:d)
 (tmp_path/'google-oauth-client.json').write_text(json.dumps({'web':{'client_id':'test.apps.googleusercontent.com','client_secret':'test-secret','redirect_uris':[CALLBACK]}}))
 v.put(m.key('guest'),{'access_token':'test-access','refresh_token':'test-refresh','expires':time.time()+10000,'account':'account-test'})
 return m,d,http

def meta(i,version='1'):
 f={'id':'file_'+str(i),'name':'Cours '+str(i)+'.pdf','version':version,'path':['Maths','Chapitre 1'],'size':'20'};f['versionKey']=revision(f);return f

def sync(m):m.jobs['guest']={'running':True,'errors':[]};m.sync('guest');assert not m.jobs['guest']['running']
def test_107_incremental_changes_and_incomplete_scan(setup):
 m,d,_=setup;d.files={f'file_{i}':meta(i) for i in range(107)};sync(m);assert len(m.read('guest')['items'])==107;assert len(d.downloads)==107
 sync(m);assert len(d.downloads)==107
 d.files['file_2']=meta(2,'2');d.files.pop('file_3');d.files['file_107']=meta(107);sync(m);h=m.read('guest')['history'][0];assert (h['changed'],h['added'],h['removed'])==(1,1,1)
 before=m.read('guest')['items'];d.fail=True;sync(m);assert m.read('guest')['items']==before;assert m.jobs['guest']['error']['code']=='INCOMPLETE_SCAN'
def test_security_and_workspace_isolation(setup):
 m,d,_=setup;d.files={'file_1':meta(1)};sync(m);c=TestClient(create_app(m));h={'Origin':ORIGIN,'X-STUDYX-Workspace':'guest'}
 assert c.get(PREFIX+'/status').status_code==403
 r=c.get(PREFIX+'/status',headers=h);assert r.status_code==200;assert 'test-secret' not in r.text;assert 'test-access' not in r.text;assert 'test-refresh' not in r.text
 assert c.post(PREFIX+'/sync',json={},headers=h).status_code==403
 key=next(iter(m.read('guest')['items']));assert c.get(PREFIX+'/files/'+key,headers=h).content.startswith(b'%PDF-')
 assert c.get(PREFIX+'/files/'+key,headers={**h,'X-STUDYX-Workspace':'different-user'}).status_code==404
 h['X-STUDYX-CSRF']=c.get(PREFIX+'/status',headers=h).json()['csrfToken'];assert c.post(PREFIX+'/settings',json={'auto':False},headers=h).status_code==200
 assert m.read('guest')['auto'] is False

def test_oauth_pkce_state_single_use(setup):
 from urllib.parse import urlparse,parse_qs
 m,_,http=setup;c=TestClient(create_app(m));h={'Origin':ORIGIN,'X-STUDYX-Workspace':'guest'};h['X-STUDYX-CSRF']=c.get(PREFIX+'/status',headers=h).json()['csrfToken'];r=c.post(PREFIX+'/oauth/start',json={},headers=h);assert r.status_code==200;q=parse_qs(urlparse(r.json()['url']).query);assert q['scope']==[SCOPE];assert q['code_challenge_method']==['S256'];assert 'test-secret' not in r.text;state=q['state'][0]
 r=c.get(PREFIX+'/oauth/callback',params={'state':'invalid','code':'abc'},follow_redirects=False);assert 'invalid-state' in r.headers['location'];assert not http.calls
 r=c.get(PREFIX+'/oauth/callback',params={'state':state,'code':'code-test'},follow_redirects=False);assert 'connected' in r.headers['location'];assert http.calls
 r=c.get(PREFIX+'/oauth/callback',params={'state':state,'code':'code-test'},follow_redirects=False);assert 'invalid-state' in r.headers['location']
def test_refresh_disconnect_keeps_cache(setup):
 m,d,http=setup;d.files={'file_1':meta(1)};sync(m);value=m.vault.get(m.key('guest'));value['expires']=0;m.vault.put(m.key('guest'),value);assert m.token('guest')['access_token']=='test-access';assert http.calls[-1].endswith('/token')
 c=TestClient(create_app(m));h={'Origin':ORIGIN,'X-STUDYX-Workspace':'guest'};h['X-STUDYX-CSRF']=c.get(PREFIX+'/status',headers=h).json()['csrfToken'];assert c.post(PREFIX+'/disconnect',json={},headers=h).status_code==200;assert m.vault.get(m.key('guest')) is None;assert len(list((m.directory('guest')/'files').glob('*.pdf')))==1

def test_drive_recursive_pagination_and_invalid_pdf_cleanup(tmp_path):
 from studyx_sync.drive import GoogleDrive
 class R:
  ok=True;status_code=200
  def __init__(self,data=None,body=b'not a pdf'):self.data=data;self.body=body
  def json(self):return self.data
  def close(self):pass
  def __enter__(self):return self
  def __exit__(self,*args):pass
  def iter_content(self,n):yield self.body
 class Listing:
  def get(self,url,params,headers,**kw):
   assert headers['Authorization']=='Bearer token-test'
   if url.endswith('/files/'+ROOT_ID):return R({'name':'GoodNotes','mimeType':'application/vnd.google-apps.folder'})
   if url.endswith('/files/file_1'):return R()
   if params.get('pageToken')=='next':return R({'files':[{'id':'file_1','name':'Cours.pdf','mimeType':'application/pdf'}]})
   if params['q'].startswith("'folder_1'"):return R({'files':[{'id':'file_2','name':'Chapitre.pdf','mimeType':'application/pdf'}]})
   return R({'files':[{'id':'folder_1','name':'Maths','mimeType':'application/vnd.google-apps.folder'}],'nextPageToken':'next'})
 d=GoogleDrive('token-test',Listing());_,files=d.walk(ROOT_ID);assert len(files)==2;assert files['file_2']['path']==['Maths']
 with pytest.raises(SyncError,match='INVALID_PDF'):d.download(files['file_1'],tmp_path/'test.pdf')
 assert not (tmp_path/'test.part').exists();assert not (tmp_path/'test.pdf').exists()

def test_local_reports_are_scoped_and_never_accept_tokens(setup):
 m,_,_=setup;c=TestClient(create_app(m));h={'Origin':ORIGIN,'X-STUDYX-Workspace':'guest'};h['X-STUDYX-CSRF']=c.get(PREFIX+'/status',headers=h).json()['csrfToken'];data={'client':'a'*8+'-'+ 'a'*4+'-'+'a'*4+'-'+'a'*4+'-'+'a'*12,'libraryCount':107,'sources':107,'indexedSources':7,'errors':0,'running':False,'lastLocalSync':1234567890000}
 assert c.post(PREFIX+'/local-report',json=data,headers=h).status_code==200
 assert c.get(PREFIX+'/status',headers=h).json()['localReports'][0]['libraryCount']==107
 assert c.post(PREFIX+'/local-report',json={**data,'refreshToken':'must-not-be-accepted'},headers=h).status_code==400
 other={**h,'X-STUDYX-Workspace':'other-workspace'};assert c.get(PREFIX+'/status',headers=other).json()['localReports']==[]
