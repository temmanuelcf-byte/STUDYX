import hashlib
import os
import re
import time
from pathlib import Path
import requests

SCOPE='https://www.googleapis.com/auth/drive.readonly'
ROOT_ID='1NnFlHEOoINNyxFHGW4IQOGGqS2ZRAn-2'
API='https://www.googleapis.com/drive/v3'
ID=re.compile(r'^[A-Za-z0-9_-]{5,200}$')
MAX_PDF=100*1024*1024
class SyncError(Exception):
    def __init__(self,code):self.code=code;super().__init__(code)

def safe_id(value):
    if not isinstance(value,str) or not ID.fullmatch(value):raise SyncError('INVALID_ID')
    return value

def revision(file):
    keys=('id','md5Checksum','size') if file.get('md5Checksum') else ('id','version','modifiedTime','size')
    raw='|'.join(str(file.get(k,'')) for k in keys)
    return hashlib.sha256(raw.encode()).hexdigest()

class GoogleDrive:
    def __init__(self,token,http=None):self.token=token;self.http=http or requests.Session()
    def get(self,path,params=None,stream=False):
        for attempt in range(3):
            try:r=self.http.get(API+path,params=params,headers={'Authorization':'Bearer '+self.token},timeout=(10,60),stream=stream)
            except requests.RequestException:raise SyncError('NETWORK_ERROR') from None
            if r.status_code in (429,500,502,503,504):
                r.close()
                if attempt<2:time.sleep(2**attempt);continue
            if r.status_code==401:r.close();raise SyncError('RECONNECT_REQUIRED')
            if r.status_code in (403,404):r.close();raise SyncError('ACCESS_DENIED')
            if not r.ok:r.close();raise SyncError('GOOGLE_ERROR')
            return r
        raise SyncError('GOOGLE_ERROR')
    def json(self,path,params=None):
        with self.get(path,params) as r:return r.json()
    def account(self):return self.json('/about',{'fields':'user(permissionId)'})['user']['permissionId']
    def walk(self,root,on_folder=lambda n:None):
        root=safe_id(root);meta=self.json('/files/'+root,{'fields':'id,name,mimeType','supportsAllDrives':'true'})
        if meta.get('mimeType')!='application/vnd.google-apps.folder':raise SyncError('FOLDER_REQUIRED')
        queue=[(root,[])];visited=set();result={}
        while queue:
            folder,path=queue.pop(0)
            if folder in visited:continue
            visited.add(folder)
            if len(visited)>2000:raise SyncError('TOO_MANY_FILES')
            on_folder(len(visited));page=None;seen_pages=set()
            while True:
                params={'q':f"'{safe_id(folder)}' in parents and trashed = false",'fields':'nextPageToken,incompleteSearch,files(id,name,mimeType,size,modifiedTime,version,md5Checksum,capabilities(canDownload))','pageSize':1000,'supportsAllDrives':'true','includeItemsFromAllDrives':'true'}
                if page:params['pageToken']=page
                data=self.json('/files',params)
                if data.get('incompleteSearch'):raise SyncError('INCOMPLETE_SCAN')
                for f in data.get('files',[]):
                    fid=safe_id(f['id']);name=str(f.get('name',''))[:500]
                    if f.get('mimeType')=='application/vnd.google-apps.folder':queue.append((fid,path+[name]))
                    elif f.get('mimeType')=='application/pdf' or name.lower().endswith('.pdf'):
                        result[fid]={**f,'path':path,'versionKey':revision(f)}
                    if len(result)>20000:raise SyncError('TOO_MANY_FILES')
                page=data.get('nextPageToken')
                if not page:break
                if page in seen_pages:raise SyncError('INCOMPLETE_SCAN')
                seen_pages.add(page)
        return meta['name'],result
    def download(self,file,target):
        if int(file.get('size') or 0)>MAX_PDF:raise SyncError('PDF_TOO_LARGE')
        if file.get('capabilities',{}).get('canDownload') is False:raise SyncError('DOWNLOAD_FORBIDDEN')
        target=Path(target);tmp=target.with_suffix('.part');size=0;digest=hashlib.md5()
        try:
            with self.get('/files/'+safe_id(file['id']),{'alt':'media','supportsAllDrives':'true'},stream=True) as response:
                fd=os.open(tmp,os.O_WRONLY|os.O_CREAT|os.O_TRUNC,0o600)
                with os.fdopen(fd,'wb') as out:
                    for chunk in response.iter_content(1024*1024):
                        if not chunk:continue
                        size+=len(chunk)
                        if size>MAX_PDF:raise SyncError('PDF_TOO_LARGE')
                        digest.update(chunk);out.write(chunk)
            with tmp.open('rb') as source:
                if not source.read(1024).lstrip().startswith(b'%PDF-'):raise SyncError('INVALID_PDF')
            if file.get('md5Checksum') and digest.hexdigest()!=file['md5Checksum']:raise SyncError('FILE_CHANGED_DURING_DOWNLOAD')
            os.replace(tmp,target)
            return size
        finally:tmp.unlink(missing_ok=True)
