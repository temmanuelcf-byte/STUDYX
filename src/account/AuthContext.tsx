import React,{createContext,useContext,useEffect,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import type {Session} from '@supabase/supabase-js';
import {cloud} from './client';
import {switchWorkspace,store} from '../legacy/core/store.js';
const Context=createContext<{session:Session|null;ready:boolean;error:string}>({session:null,ready:false,error:''});
export const useAccount=()=>useContext(Context);
export function AuthProvider({children}:{children:React.ReactNode}) {
 const navigate=useNavigate();
 const[state,setState]=useState({session:null as Session|null,ready:false,error:''});
 useEffect(()=>{
  let alive=true, queue=Promise.resolve(), current:string|undefined;
  const apply=(session:Session|null)=>{queue=queue.then(async()=>{
   if(!alive)return;const next=session?.user.id||'';
   if(current!==undefined&&current!==next){setState(s=>({...s,ready:false}));if(await store.flush()===false)throw new Error('Local persistence');if(!session){localStorage.removeItem('studyx.guest');location.hash='/bienvenue';}location.reload();return;}
   if(current!==next){
    setState(s=>({...s,ready:false}));await switchWorkspace(next);current=next;
    if(session&&!store.state.settings.accountProfileInitialized){
     const name=session.user.user_metadata?.display_name;
     if(store.state.profile.name==='Élève'&&typeof name==='string'&&name.trim())store.state.profile.name=name.trim().slice(0,60);
     store.state.settings.accountProfileInitialized=true;store.save();
     if(await store.flush()===false)throw new Error('Profile persistence');
     store.emit('change');
    }
   }
   if(alive)setState({session,ready:true,error:''});
  }).catch(()=>{if(alive)setState({session:null,ready:false,error:'Impossible d’ouvrir cet espace. Tes données sont conservées. Recharge la page.'})});};
  async function start(){
   if(!cloud){apply(null);return;}
   // Dashboard recovery links use the implicit flow; app-requested links use PKCE.
   // Remove credentials from the address bar before any asynchronous work.
   const fragment=new URLSearchParams(location.hash.slice(1));
   if(fragment.get('type')==='recovery'){
    const access=fragment.get('access_token'),refresh=fragment.get('refresh_token');
    history.replaceState(history.state,'',location.pathname+'#/nouveau-mot-de-passe');
    if(!access||!refresh){navigate('/connexion?retour=erreur',{replace:true});apply(null);return;}
    const{data,error}=await cloud.auth.setSession({access_token:access,refresh_token:refresh});
    navigate(error?'/connexion?retour=erreur':'/nouveau-mot-de-passe',{replace:true});apply(error?null:data.session);return;
   }
   if(fragment.has('error')){history.replaceState(history.state,'',location.pathname+'#/connexion');navigate('/connexion?retour=erreur',{replace:true});apply(null);return;}
   const params=new URLSearchParams(location.search),code=params.get('code'),mode=params.get('auth');
   if(code){const{error}=await cloud.auth.exchangeCodeForSession(code);history.replaceState(history.state,'',location.pathname+location.hash);navigate(error?'/connexion?retour=erreur':mode==='recovery'?'/nouveau-mot-de-passe':'/compte',{replace:true});}
   else if(params.get('error')){history.replaceState(history.state,'',location.pathname+location.hash);navigate('/connexion?retour=erreur',{replace:true});}
   const{data,error}=await cloud.auth.getSession();if(error){apply(null);return;}apply(data.session);
  }
  void start();
  const sub=cloud?.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>apply(session),0)});
  return()=>{alive=false;sub?.data.subscription.unsubscribe();};
 },[]);
 return <Context.Provider value={state}>{state.error?<div className="account-loading" role="alert">{state.error}<button onClick={()=>location.reload()}>Recharger</button></div>:!state.ready?<div className="account-loading" role="status">Ouverture de ton espace…</div>:children}</Context.Provider>;
}
