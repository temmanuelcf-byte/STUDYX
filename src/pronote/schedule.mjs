export const AUTO_SYNC_MS=5*60*1000;
const millis=value=>{const n=typeof value==='number'?value:Date.parse(value||'');return Number.isFinite(n)&&n>0?n:0};
/** @param {{lastSync?: string|number|null,lastAttempt?:number,retryNotBefore?:number}} options */
export function nextAutoSyncAt({lastSync,lastAttempt=0,retryNotBefore=0}={}){return Math.max(millis(lastSync)?millis(lastSync)+AUTO_SYNC_MS:0,millis(lastAttempt)?millis(lastAttempt)+AUTO_SYNC_MS:0,millis(retryNotBefore));}
/** @param {{enabled?:boolean,connected?:boolean,visible?:boolean,online?:boolean,busy?:boolean,now?:number,lastSync?:string|number|null,lastAttempt?:number,retryNotBefore?:number}} options */
export function autoSyncDue({enabled=true,connected=false,visible=true,online=true,busy=false,now=Date.now(),...times}={}){return enabled&&connected&&visible&&online&&!busy&&now>=nextAutoSyncAt(times);}
