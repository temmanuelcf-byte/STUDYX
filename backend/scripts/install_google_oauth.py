"""Install a downloaded Google Web OAuth JSON locally, without printing any secret."""
import json,os,sys,tempfile
from pathlib import Path
TARGET=Path.home()/'Library/Application Support/STUDYX Sync/google-oauth-client.json'
CALLBACK='http://127.0.0.1:8766/api/studyx-sync/oauth/callback'
def install(path):
    source=Path(path).expanduser()
    if source.stat().st_size>100000:raise ValueError('Fichier inattendu.')
    data=json.loads(source.read_text());web=data.get('web',{})
    if not web.get('client_id','').endswith('.apps.googleusercontent.com') or not web.get('client_secret'):raise ValueError('Sélectionne un fichier JSON de client OAuth Application Web Google.')
    if CALLBACK not in web.get('redirect_uris',[]):raise ValueError('Ajoute d’abord cette URI de redirection dans Google Cloud : '+CALLBACK)
    TARGET.parent.mkdir(parents=True,exist_ok=True,mode=0o700);os.chmod(TARGET.parent,0o700)
    fd,tmp=tempfile.mkstemp(dir=TARGET.parent)
    try:
        with os.fdopen(fd,'w') as f:json.dump(data,f)
        os.chmod(tmp,0o600);os.replace(tmp,TARGET)
    finally:Path(tmp).unlink(missing_ok=True)
    print('Configuration OAuth installée dans le dossier privé de STUDYX Sync. Ouvre la page Sync pour connecter Google.')
if __name__=='__main__':
    try:install(sys.argv[1])
    except (ValueError,OSError,KeyError,IndexError):print('Configuration non installée. Vérifie le JSON Application Web et son URI de redirection, puis réessaie.');sys.exit(1)
