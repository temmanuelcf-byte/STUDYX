import project from './project.json';
import { createClient } from '@supabase/supabase-js';
const env = (import.meta as any).env;
const url = env.VITE_SUPABASE_URL || project.url || '';
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || project.publishableKey || '';
function safePublicKey(value:string){if(value.startsWith('sb_publishable_'))return true;try{return JSON.parse(atob(value.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon';}catch{return false;}}
export const cloudConfigured = env.VITE_ACCOUNTS_DISABLED !== '1' && /^https:\/\/[^/]+/.test(url) && !!key && !key.includes('REMPLACER') && safePublicKey(key);
export const cloud = cloudConfigured ? createClient(url, key, { auth: { flowType: 'pkce', detectSessionInUrl: false, persistSession: true, autoRefreshToken: true, storageKey: 'studyx.auth' } }) : null;
export const callbackURL = (mode = 'confirm') => `${location.origin}${location.pathname}?auth=${mode}`;
export function accountError(error: any) {
 const code=error?.code, message=String(error?.message||'');
 if(!navigator.onLine) return 'Tu es hors connexion. Ton espace local reste disponible.';
 if(code==='invalid_credentials'||/invalid login credentials/i.test(message))return 'Adresse e-mail ou mot de passe incorrect.';
 if(code==='email_not_confirmed')return 'Confirme ton adresse e-mail avant de te connecter.';
 if(code==='over_email_send_rate_limit'||/rate limit/i.test(message))return 'La limite d’envoi des e-mails est atteinte. Patiente avant de réessayer ; avec l’expéditeur de test Supabase, la limite est de deux e-mails par heure pour tout le projet.';
 if(code==='email_address_not_authorized'||/email address.*not authorized/i.test(message))return 'L’expéditeur de test refuse cette adresse. Le propriétaire du projet doit configurer un service d’envoi SMTP autorisé.';
 if(code==='unexpected_failure'&&/sending.*email|email.*sending/i.test(message))return 'Le service n’a pas pu envoyer l’e-mail. La configuration de l’expéditeur doit être vérifiée dans Supabase.';
 if(code==='weak_password')return 'Choisis un mot de passe plus long et moins courant.';
 if(code==='user_already_exists')return 'La création n’a pas abouti. Essaie la connexion ou la récupération du mot de passe.';
 if(code==='40001'||/conflit|conflict/i.test(message))return 'Une sauvegarde plus récente existe sur ton compte. Consulte-la avant de remplacer quoi que ce soit.';
 return 'L’opération n’a pas abouti. Vérifie ta connexion et réessaie. Si le problème persiste, consulte le guide de configuration.';
}

// Public auth policy only; no administrative key or account data is requested.
export async function emailConfirmationRequired(signal?:AbortSignal):Promise<boolean|null>{
 if(!cloudConfigured)return null;
 try{const response=await fetch(`${url}/auth/v1/settings`,{headers:{apikey:key},cache:'no-store',signal});if(!response.ok)return null;const settings=await response.json();return typeof settings.mailer_autoconfirm==='boolean'?!settings.mailer_autoconfirm:null;}catch{return null;}
}
