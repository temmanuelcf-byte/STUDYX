import './account.css';
import React,{useEffect,useState,useRef} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {Cloud,Download,Upload,ShieldCheck,LogOut,Trash2,RefreshCw,HardDrive,ArrowUpRight,WifiOff,CheckCircle2,PlugZap,UserRound,LockKeyhole,ChevronDown} from 'lucide-react';
import {useAccount} from './AuthContext';
import {usePronote} from '../pronote/PronoteProvider';
import {createPronoteAPI, PronoteError} from '../pronote/api.mjs';
import {cloud,accountError,callbackURL} from './client';
import {store,exportComplete,restoreComplete,resetComplete} from '../legacy/core/store.js';
type Remote={revision:number;updated_at:string;payload?:any};
export default function Account(){const{session}=useAccount(),nav=useNavigate();const[remote,setRemote]=useState<Remote|null>(null),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(''),[deleteWord,setDeleteWord]=useState('');
 const uid=session?.user.id;
 const pronote=usePronote();
 const inFlight=useRef(false);const[online,setOnline]=useState(navigator.onLine);
 useEffect(()=>{const update=()=>setOnline(navigator.onLine);window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update)}},[]);
 useEffect(()=>{if(!uid||!cloud)return;let active=true;setLoaded(false);cloud.from('studyx_backups').select('revision,updated_at').eq('user_id',uid).maybeSingle().then(({data,error})=>{if(!active)return;if(error)setError('La sauvegarde n’a pas pu être consultée. Vérifie la connexion et la configuration du projet.');else{setRemote(data);setLoaded(true)}});return()=>{active=false}},[uid]);
 if(!session)return <div className="account-page"><section className="account-hero"><span className="account-avatar"><UserRound size={32}/></span><div><span className="eyebrow">TON ESPACE PERSONNEL</span><h1>À ton rythme, sur cet appareil.</h1><p>Tu utilises l’espace invité. Tes cours et tes révisions restent accessibles sans compte.</p></div></section><div className="account-grid"><section className="panel account-card"><span className="account-section-icon"><HardDrive/></span><h2>Ton espace local</h2><p>Les données invitées restent dans ce navigateur. Conserve une copie pour pouvoir les retrouver.</p><Link to="/sauvegardes" className="secondary"><Download size={16}/>Exporter mes données</Link></section><section className="panel account-card"><span className="account-section-icon"><Cloud/></span><h2>Retrouver ton espace ailleurs</h2><p>Un compte permet de déposer une sauvegarde privée et de la restaurer sur un autre appareil. Tu choisis quand l’envoyer.</p><div className="toolbar"><Link to="/inscription" className="primary">Créer mon compte</Link><Link to="/connexion" className="secondary">Me connecter</Link></div></section></div></div>;

 async function action(fn:()=>Promise<void>){if(inFlight.current)return;inFlight.current=true;setBusy(true);setError('');setMessage('');try{await fn()}catch(e){setError(e instanceof PronoteError ? e.message : accountError(e))}finally{inFlight.current=false;setBusy(false)}}
 async function inspect(){const{data,error}=await cloud!.from('studyx_backups').select('revision,updated_at').eq('user_id',uid!).maybeSingle();if(error)throw error;setRemote(data);setLoaded(true);return data as Remote|null}
 async function upload(){if(!loaded)return;const old=remote;const warning=old?'Cette action remplacera la sauvegarde du compte. Les données de cet appareil, fichiers et conversations compris, seront envoyées en ligne.':'Envoyer les données de cet appareil, fichiers et conversations compris, vers ta sauvegarde privée en ligne ?';if(!confirm(warning))return;await action(async()=>{const document=await exportComplete();if(new Blob([JSON.stringify(document)]).size>19*1048576){setError('Cette sauvegarde dépasse 19 Mo. Utilise l’export local pour conserver tous tes fichiers.');return;}const{data,error}=await cloud!.rpc('save_studyx_backup',{document,expected_revision:old?.revision||0});if(error)throw error;setRemote({revision:Number(data),updated_at:new Date().toISOString()});setMessage('Sauvegarde privée enregistrée. Tu pourras la restaurer sur un autre appareil.');});}
 async function restore(){if(!remote)return;if(!confirm('Remplacer les données de cet espace sur cet appareil par la sauvegarde du compte ? Exporte d’abord tes notes récentes depuis Paramètres.'))return;await action(async()=>{const{data,error}=await cloud!.from('studyx_backups').select('revision,updated_at,payload').eq('user_id',uid!).single();if(error)throw error;await restoreComplete(data.payload);setRemote({revision:data.revision,updated_at:data.updated_at});setMessage('Tes données ont été restaurées sur cet appareil.');});}
 async function logout(){await action(async()=>{if(await store.flush()===false)throw new Error('local save');const{error}=await cloud!.auth.signOut({scope:'local'});if(error)throw error;localStorage.removeItem('studyx.guest');nav('/bienvenue');});}
 async function erase() {
  if (deleteWord !== 'SUPPRIMER') return;
  if (!confirm('Supprimer définitivement ce compte et sa sauvegarde en ligne ? Cette action est irréversible. Exporte tes données avant de continuer.')) return;
  await action(async () => {
   if (pronote?.status?.linked || pronote?.status?.connected) {
    const api = createPronoteAPI(session.user.id, undefined, () => session.access_token);
    await api.status();
    await api.disconnect();
   }
   const {error} = await cloud!.rpc('delete_studyx_account');
   if (error) throw error;
   await resetComplete();
   await cloud!.auth.signOut({scope:'local'});
   localStorage.removeItem('studyx.guest');
   nav('/bienvenue');
  });
 }
 const displayName=typeof session.user.user_metadata?.display_name==='string'&&session.user.user_metadata.display_name.trim()?session.user.user_metadata.display_name:'Élève';
 const backupDate=remote?new Intl.DateTimeFormat('fr-FR',{timeZone:'Pacific/Tahiti',dateStyle:'medium',timeStyle:'short'}).format(new Date(remote.updated_at)):null;
 return <div className="account-page" aria-busy={busy}>
  <header className="account-hero"><span className="account-avatar" aria-hidden="true">{Array.from(displayName)[0]?.toLocaleUpperCase('fr-FR')}</span><div className="account-hero-copy"><span className="eyebrow">UN ESPACE À TOI</span><h1>Mon compte</h1><p>{displayName}, retrouve ici ton profil, tes sauvegardes et tes réglages.</p></div><span className="account-session"><CheckCircle2 size={15}/>Compte connecté</span></header>
  {!online&&<p className="account-offline" role="status"><WifiOff size={18}/>Tu es hors connexion. Ton espace local reste disponible ; les sauvegardes en ligne attendent le retour d’Internet.</p>}
  {error&&<p className="auth-message error" role="alert">{error}</p>}{message&&<p className="auth-message" role="status">{message}</p>}
  <div className="account-overview" aria-label="Emplacement de mes données"><div><HardDrive/><span><b>Sur cet appareil</b><small>Espace distinct pour ce compte</small></span></div><div><Cloud/><span><b>{!loaded?'Sauvegarde à vérifier':remote?'Copie en ligne disponible':'Pas encore de copie en ligne'}</b><small>{!loaded?'Actualise pour consulter son état':remote?`Version ${remote.revision} · ${backupDate} (Tahiti)`:'Envoi manuel depuis cette page'}</small></span></div></div>
  <div className="account-grid">
   <section className="panel account-card"><div className="account-card-heading"><span className="account-section-icon"><UserRound/></span><div><span className="account-kicker">PROFIL</span><h2>Ton identité</h2></div></div><dl className="account-identity"><div><dt>Prénom du compte</dt><dd>{displayName}</dd></div><div><dt>Adresse e-mail</dt><dd>{session.user.email}</dd></div></dl><p>Ce compte utilise son propre espace sur cet appareil. Les données de l’espace invité sont conservées séparément.</p><div className="account-actions"><Link to="/parametres" className="secondary">Modifier mon profil local<ArrowUpRight size={16}/></Link><button className="secondary" disabled={busy||!online} onClick={()=>action(async()=>{const{error}=await cloud!.auth.resetPasswordForEmail(session.user.email!,{redirectTo:callbackURL('recovery')});if(error)throw error;setMessage('Si l’envoi est autorisé, un lien de changement de mot de passe arrivera par e-mail.');})}><LockKeyhole size={16}/>Changer mon mot de passe</button><button className="secondary" disabled={busy} onClick={logout}><LogOut size={16}/>Me déconnecter</button></div></section>
   <section className="panel account-card account-cloud"><div className="account-card-heading"><span className="account-section-icon"><Cloud/></span><div><span className="account-kicker">À TON INITIATIVE</span><h2>Sauvegarde privée</h2></div></div><p>Envoie une copie complète puis retrouve-la depuis un autre appareil connecté au même compte.</p><div className="account-backup-state"><span className="account-status-dot" data-ready={!!remote}/><div><b>{!loaded?'Sauvegarde non consultée.':remote?'Dernière sauvegarde':'Aucune sauvegarde en ligne pour le moment.'}</b>{remote&&<><time dateTime={remote.updated_at}>{backupDate} · Tahiti</time><small>Version {remote.revision}</small></>}</div></div><p className="account-warning">L’envoi inclut tes documents et conversations. Les changements ne sont pas fusionnés automatiquement. Une restauration remplace les données locales de cet espace.</p><div className="account-actions"><button className="primary" disabled={busy||!loaded||!online} onClick={upload}><Upload size={16}/>{busy?'Un instant…':'Sauvegarder en ligne'}</button><button className="secondary" disabled={busy||!remote||!online} onClick={restore}><Download size={16}/>Restaurer sur cet appareil</button><button className="secondary" disabled={busy||!online} onClick={()=>action(async()=>{await inspect();setMessage('État de la sauvegarde actualisé.')})}><RefreshCw size={16} className={busy?'account-spin':''}/>Actualiser</button></div><p className="account-status">Limite d’envoi : 19 Mo. Pour les gros documents, conserve aussi un export local.</p></section>
   <section className="panel account-card account-export"><div className="account-card-heading"><span className="account-section-icon"><Download/></span><div><span className="account-kicker">UNE COPIE À TOI</span><h2>Exporter mes données</h2></div></div><p>L’export local inclut les données de cet espace et ses fichiers. Garde-le avant de restaurer une autre sauvegarde.</p><div className="account-actions"><Link className="secondary" to="/sauvegardes">Exporter ou importer un fichier<ArrowUpRight size={16}/></Link><Link to="/confidentialite" className="secondary"><ShieldCheck size={16}/>Comprendre mes données</Link></div><details className="account-help"><summary>Retrouver mes anciennes données invitées<ChevronDown size={16}/></summary><p>Déconnecte-toi, ouvre l’espace invité et exporte ses données. Reconnecte-toi ensuite pour importer ce fichier dans ton compte.</p></details></section>
   <section className="panel account-card">
    <div className="account-card-heading">
     <span className="account-section-icon"><PlugZap/></span>
     <div><h2>PRONOTE</h2></div>
    </div>
    <p>{pronote?.status?.linked ? 'Liaison enregistrée pour ce compte sur ce Mac.' : 'Relie ton espace élève pour retrouver ta connexion PRONOTE sur ce Mac.'}</p>
    <Link className="secondary" to="/pronote">Gérer ma liaison PRONOTE<ArrowUpRight size={15}/></Link>
   </section>
   <section className="panel account-card account-danger"><details><summary><span className="account-section-icon"><Trash2/></span><span><b>Supprimer mon compte</b><small>Compte, sauvegarde et espace local associé</small></span><ChevronDown size={18}/></summary><div className="account-danger-body"><p>La suppression efface le compte, sa sauvegarde en ligne et les données locales de ce compte sur cet appareil. L’ancien espace invité et les exports téléchargés sont conservés.</p><label className="settings-field">Saisis SUPPRIMER pour confirmer<input className="form-control" value={deleteWord} onChange={e=>setDeleteWord(e.target.value)} autoComplete="off"/></label><button className="danger-button" disabled={busy||!online||deleteWord!=='SUPPRIMER'} onClick={erase}>Supprimer définitivement mon compte</button></div></details></section>
  </div>
 </div>
}
