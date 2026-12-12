import React,{useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {PlugZap,QrCode,RefreshCw,ShieldCheck,Upload,LogOut,Trash2,CalendarDays,Check,ArrowUpRight,WifiOff,BookOpen,GraduationCap} from 'lucide-react';
import {usePronote,usePronoteData} from './PronoteProvider';
import {syncLabel,tahitiTime} from './PronoteOverview';
import {decodeQRImage} from './qr';
const SCHOOL='https://9840394f.index-education.net/pronote/';
export default function PronoteSettings(){
 const p=usePronote(),data=usePronoteData();const[qrReady,setQrReady]=useState(false),[localError,setLocalError]=useState(''),[decoding,setDecoding]=useState(false),[tab,setTab]=useState('homework'),[confirmDelete,setConfirmDelete]=useState(false);
 const calendarFile=useRef<HTMLInputElement>(null);
 const username=useRef<HTMLInputElement>(null),password=useRef<HTMLInputElement>(null),securityCode=useRef<HTMLInputElement>(null);
 const qr=useRef<any>(null),pin=useRef<HTMLInputElement>(null),accountPin=useRef<HTMLInputElement>(null),raw=useRef<HTMLTextAreaElement>(null);
 const working=!!p.busy||decoding;const latest=(key:string)=>(data?.[key]||[]).filter((row:any)=>!data?.namespace||row.sourceNamespace===data.namespace);
 const items=latest(tab),counts={lessons:latest('lessons').length,homework:latest('homework').length,grades:latest('grades').length,evaluations:latest('evaluations').length};
 const status = p.status;
 const linkState = status?.linkState;
 const linked = !!status?.linked;
 const statusTitle = p.service === 'checking' ? 'Vérification du service…' :
   p.service === 'offline' ? 'Connecteur PRONOTE indisponible' :
   p.service === 'auth' ? 'Compte STUDYX à vérifier' :
   p.config.unlinkPending ? 'Retrait de la liaison en attente' :
   status?.connected ? (status.mode === 'demo' ? 'Démonstration connectée' : 'PRONOTE connecté') :
   linkState === 'remembered' ? 'Liaison PRONOTE enregistrée' :
   linkState === 'reconnect' ? 'PRONOTE à reconnecter' : 'Prêt à connecter';
 const linkText = p.workspace === 'guest' ? null :
   p.config.unlinkPending ? 'Le retrait se terminera au retour du connecteur.' :
   linked ? 'La liaison est enregistrée sur cet appareil pour ce compte STUDYX.' :
   linkState === 'unavailable' ? 'Vérifie l’accès au Trousseau de ce Mac pour conserver la liaison.' :
   linkState === 'reconnect' ? 'Reconnecte ton espace élève pour rétablir la liaison.' :
   status?.connected && status.mode !== 'demo' ? 'Session temporaire. Essaie la connexion par QR code pour garder la liaison.' :
   'Connecte ton espace élève pour le lier à ton compte STUDYX sur cet appareil.';

 async function image(file?:File){if(!file)return;setDecoding(true);setLocalError('');qr.current=null;setQrReady(false);try{qr.current=await decodeQRImage(file);setQrReady(true)}catch(e:any){setLocalError(e.message)}finally{setDecoding(false)}}
 async function connect(event:React.FormEvent){event.preventDefault();setLocalError('');if(working)return;let payload=qr.current;try{if(!payload&&raw.current?.value){try{payload=JSON.parse(raw.current.value)}catch{throw Error('Le contenu QR n’est pas un JSON valide.');}}if(!payload)throw Error('Choisis d’abord une image de ton QR code PRONOTE.');const code=pin.current?.value||'';if(!/^\d{4}$/.test(code))throw Error('Saisis le code à 4 chiffres choisi lors de la création du QR.');await p.connectQR({qrCode:payload,pin:code,...(accountPin.current?.value?{accountPin:accountPin.current.value}:{})});}catch(e:any){setLocalError(e.message)}finally{qr.current=null;setQrReady(false);if(pin.current)pin.current.value='';if(accountPin.current)accountPin.current.value='';if(raw.current)raw.current.value='';}}
 return <div className="feature-page pronote-page"><div className="feature-header"><div><div className="eyebrow">TON ÉTABLISSEMENT · TON ESPACE</div><h1>PRONOTE, dans STUDYX.</h1><p>Retrouve tes cours, tes devoirs et tes résultats au même endroit.</p></div><span className="pronote-symbol"><PlugZap size={29}/></span></div>
 <section className="panel pronote-status-panel" aria-label="État du connecteur">
   <div>
     <span className={`pronote-status-dot ${p.service === 'ready' && status?.connected ? 'connected' : ''}`}/>
     <div>
       <h2>{statusTitle}</h2>
       <p>{data?.lastSync ? `Dernier import : ${syncLabel(data.lastSync)} · Tahiti` : 'Aucune donnée scolaire importée pour le moment.'}</p>
       {linkText ? <p>{linkText}</p> : p.service === 'ready' && p.workspace === 'guest' && <p><Link to="/connexion">Connecte-toi à STUDYX</Link> pour retrouver ta liaison sur cet appareil.</p>}
     </div>
   </div>
   <div className="toolbar">
     <button className="secondary" disabled={working} onClick={p.refresh}><RefreshCw size={16}/>Vérifier le service</button>
     {p.service === 'ready' && <button className="primary" disabled={working || p.service !== 'ready' || p.config.unlinkPending || (!status?.connected && linkState !== 'remembered')} onClick={p.sync}>
       <RefreshCw size={16} className={p.busy ? 'pronote-spin' : ''}/>{p.busy || (linkState === 'remembered' ? 'Reprendre et synchroniser' : 'Synchroniser')}
     </button>}
   </div>
 </section>
 {(p.error||localError)&&<div className="pronote-message error" role="alert"><WifiOff size={19}/><p>{localError||p.error}</p></div>}
 {p.service !== 'ready' && <section className="panel pronote-connect">
   <h2>Accéder à PRONOTE</h2>
   <p>Tu peux consulter tes notes et tes devoirs sur le portail du lycée Samuel Raapoto. Ils ne seront pas copiés dans STUDYX tant que la synchronisation est indisponible.</p>
   <div className="toolbar">
     <a className="primary" href={SCHOOL+'eleve.html'} target="_blank" rel="noopener noreferrer">Ouvrir l’espace élève du lycée</a>
     {p.service==='auth' && <Link className="secondary" to="/connexion">Se connecter à STUDYX</Link>}
   </div>
 </section>}
 {p.service==='ready' && <>
 <section className="panel pronote-connect"><div className="section-head"><h2>Synchroniser avec mes identifiants</h2><span className="tag">Sans QR code</span></div><p>Connecte ton espace élève du lycée Samuel Raapoto. STUDYX récupère ensuite les cours, devoirs, notes, coefficients et évaluations disponibles directement dans ton espace.</p><form autoComplete="off" onSubmit={async e=>{e.preventDefault();if(working)return;try{await p.connectPassword({username:username.current?.value.trim(),password:password.current?.value,...(securityCode.current?.value?{accountPin:securityCode.current.value}:{})})}finally{if(password.current)password.current.value='';if(securityCode.current)securityCode.current.value='';}}}><label className="settings-field">Identifiant PRONOTE<input ref={username} className="form-control" required maxLength={256} autoComplete="off" disabled={working}/></label><label className="settings-field">Mot de passe PRONOTE<input ref={password} type="password" className="form-control" required maxLength={1024} autoComplete="off" disabled={working}/></label><label className="settings-field">Code de sécurité supplémentaire, si demandé<input ref={securityCode} type="password" className="form-control" maxLength={128} autoComplete="off" disabled={working}/></label><button type="submit" className="primary" disabled={working||p.service!=='ready'}><RefreshCw size={17}/>{p.busy||'Connecter et importer mes données'}</button></form><p className="pronote-privacy"><ShieldCheck size={17}/>Le mot de passe sert une seule fois à ouvrir ton espace élève. La durée de la connexion dépend du service utilisé. Si le lycée impose une autre validation, essaie la connexion par QR code.</p></section>
 <div className="pronote-layout"><section className="panel pronote-connect"><div className="section-head"><h2><QrCode size={22}/>Connexion par QR code</h2><span className="tag">Samuel Raapoto</span></div><p>Dans ton espace PRONOTE, ouvre le menu du QR code pour l’application mobile. Crée le code à quatre chiffres, puis importe ici l’image obtenue.</p><a href={SCHOOL} target="_blank" rel="noopener noreferrer" className="secondary">Ouvrir mon PRONOTE<ArrowUpRight size={15}/></a><form onSubmit={connect} autoComplete="off"><label className={`pronote-upload ${qrReady?'ready':''}`}>{qrReady?<Check size={24}/>:<QrCode size={26}/>}<b>{decoding?'Lecture de l’image…':qrReady?'QR code prêt':'Choisir l’image du QR code'}</b><small>Lecture locale · PNG, JPEG ou WebP</small><input aria-label="Image du QR code PRONOTE" type="file" accept="image/png,image/jpeg,image/webp" disabled={working} onChange={e=>{void image(e.target.files?.[0]);e.target.value=''}}/></label><label className="settings-field">Code du QR (4 chiffres)<input className="form-control" ref={pin} type="password" inputMode="numeric" pattern="[0-9]{4}" minLength={4} maxLength={4} autoComplete="off" disabled={working}/></label><details className="pronote-additional"><summary>Sécurité supplémentaire ou contenu QR manuel</summary><label className="settings-field">Code de sécurité du compte, si PRONOTE le demande<input ref={accountPin} className="form-control" type="password" autoComplete="off" maxLength={128} disabled={working}/></label><label className="settings-field">Contenu JSON du QR code<textarea ref={raw} className="form-control" maxLength={16384} autoComplete="off" spellCheck={false} disabled={working}/></label></details><button type="submit" className="primary" disabled={working||p.service!=='ready'}><PlugZap size={17}/>{p.busy==='Connexion'?'Connexion…':'Connecter et synchroniser'}</button></form><p className="pronote-privacy"><ShieldCheck size={17}/>Le formulaire efface le QR et ses codes après usage. Avec ton compte STUDYX, le Trousseau du Mac peut conserver l’accès PRONOTE entre deux ouvertures.</p></section>
 <div className="pronote-side"><section className="panel"><span className="eyebrow">ESSAI SANS DONNÉES PERSONNELLES</span><h2>La démonstration officielle</h2><p>Teste le parcours avec le compte de démonstration public de PRONOTE. Ses données restent identifiées et n’entrent pas dans tes moyennes ou tes devoirs personnels.</p><button className="secondary" disabled={working||p.service!=='ready'} onClick={p.connectDemo}><GraduationCap size={17}/>Connecter la démonstration</button></section><section className="panel"><h2>Synchroniser à ton rythme</h2><label className="check-row"><input type="checkbox" checked={!!p.config.autoSync} onChange={e=>p.configure({autoSync:e.target.checked})}/>Synchronisation automatique</label><p className="engine-disclosure">Toutes les 5 minutes, uniquement quand STUDYX est visible et connecté. La synchronisation manuelle respecte un délai minimum de 5 minutes. Aucun service en arrière-plan quand l’application est fermée.</p><p className="engine-disclosure">Après un échec automatique, nouvel essai au plus tôt dans 5 minutes, ou plus tard si PRONOTE impose un délai.</p><div className="toolbar"><Link to="/emploi-du-temps" className="secondary"><CalendarDays size={16}/>Mon emploi du temps</Link><Link to="/notes" className="secondary"><GraduationCap size={16}/>Mes notes</Link></div></section></div></div>
 </>}
 <section className="panel pronote-connect">
   <h2>Importer mon emploi du temps</h2>
   <p>Si ton lycée propose l’export iCal, télécharge le fichier .ics depuis PRONOTE et sélectionne-le ici. Cet import ajoute les cours uniquement. Réimporte le fichier après un changement d’horaire.</p>
   <div className="toolbar">
     <button className="secondary" disabled={working} onClick={()=>calendarFile.current?.click()}><Upload size={17}/>Importer un fichier ICS</button>
     <input hidden ref={calendarFile} aria-label="Calendrier PRONOTE ICS" type="file" accept=".ics,text/calendar" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void p.importICS(file)}}/>
     <Link className="secondary" to="/emploi-du-temps"><CalendarDays size={17}/>Voir mon emploi du temps</Link>
   </div>
 </section>
 <section className="panel pronote-data"><div className="section-head"><div><span className="eyebrow">SUR CET APPAREIL</span><h2>{data?.mode==='demo'?'Aperçu de la démonstration':'Données importées'}</h2></div><span className="tag">{data?.mode==='demo'?'DÉMO':data?.mode==='ics'?'ICS':'PRONOTE'}</span></div><p className="engine-disclosure">Les données déjà importées restent lisibles sans réseau. Les sauvegardes STUDYX peuvent les inclure : garde tes exports privés.</p><div className="pronote-counts">{[['lessons','Cours'],['homework','Devoirs'],['grades','Notes'],['evaluations','Évaluations']].map(([key,label])=><button key={key} className={tab===key?'active':''} aria-pressed={tab===key} onClick={()=>setTab(key)}><b>{counts[key]}</b><span>{label}</span></button>)}</div>
 {data?.snapshot?.window&&<p className="engine-disclosure">Fenêtre du calendrier : {data.snapshot.window.start} → {data.snapshot.window.end}. Les notes et évaluations couvrent les périodes disponibles.</p>}
 {!!data?.snapshot?.warnings?.length&&<div className="pronote-message"><p>{data.snapshot.warnings.map((w:any)=>typeof w==='string'?w:w.message).join(' ')}</p></div>}
 {items.length?<div className="pronote-records" role="list">{items.slice(0,100).map((row:any,i:number)=><article role="listitem" key={row.sourceKey||row.id||i}><BookOpen size={18}/><div><b>{tab==='lessons'?(row.subjectLabel||row.subject||row.title):row.title||row.description||row.subjectLabel||'Évaluation'}</b><small>{row.subjectLabel||row.subject||''} {row.date||row.dueDate||row.start?.slice(0,10)||''}{row.periodId?' · '+(data?.snapshot?.periods?.find((x:any)=>x.id===row.periodId)?.name||''):''}</small>{tab==='homework'&&row.description&&<p>{row.description}</p>}{tab==='evaluations'&&row.acquisitions?.length>0&&<p>{row.acquisitions.map((x:any)=>[x.name,x.level].filter(Boolean).join(' : ')).join(' · ')}</p>}</div><span className="pronote-record-value">{tab==='grades'?`${row.value??row.valueLabel??'—'} / ${row.outOf??row.bareme??20}`:tab==='lessons'?`${tahitiTime(row.start)}–${tahitiTime(row.end)}`:''}{tab==='grades'&&<small>coef. {row.coefficient??row.coef??1}</small>}</span></article>)}{items.length>100&&<p>100 premiers éléments affichés. Tous les éléments importés restent enregistrés dans le cache.</p>}</div>:<div className="pronote-empty"><BookOpen size={30}/><h3>{data?.lastSync?'Aucun élément disponible dans cette catégorie':'Tes données apparaîtront ici'}</h3><p>{data?.lastSync?'L’accès dépend des informations et droits disponibles dans PRONOTE.':'Connecte la démonstration, ton QR code, ou importe un calendrier ICS.'}</p></div>}</section>
 <section className="panel pronote-control"><div><h2>Tu gardes le contrôle</h2><p>Déconnecter PRONOTE retire la liaison de ce compte sur cet appareil. Effacer les imports retire aussi les données PRONOTE et ICS de cet espace.</p></div><div className="toolbar"><button className="secondary" disabled={working || p.service !== 'ready' || (!status?.connected && !linked && linkState !== 'unavailable')} onClick={p.disconnect}><LogOut size={16}/>Déconnecter</button><button className="danger-button" disabled={working||!data?.lastSync} onClick={()=>setConfirmDelete(true)}><Trash2 size={16}/>Effacer les imports</button></div>{confirmDelete&&<div className="pronote-delete-confirm" role="group" aria-label="Confirmer la suppression des imports"><p>Effacer tous les imports PRONOTE, de démonstration et ICS de cet espace ? Cette action retire aussi la liaison PRONOTE.</p><button className="danger-button" disabled={working} onClick={async()=>{await p.remove();setConfirmDelete(false)}}>Confirmer l’effacement</button><button className="secondary" onClick={()=>setConfirmDelete(false)}>Annuler</button></div>}</section>
 <p className="pronote-footer">Connecteur indépendant, fondé sur pronotepy. Aucune protection PRONOTE n’est contournée. Avant une mise à disposition publique, les autorisations de l’établissement et de l’éditeur doivent être vérifiées. <a href="https://github.com/bain3/pronotepy" target="_blank" rel="noopener noreferrer">Projet open source</a></p></div>
}
