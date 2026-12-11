/* Pont entre les vues locales récupérées et la SPA React. */
export function navigate(path,{replace=false}={}){if(replace)location.replace('#'+path);else location.hash=path;}
export function refresh(){window.dispatchEvent(new Event('studyx:refresh'));}
export function mountView(node){const el=document.getElementById('legacy-stage');if(el&&node)el.replaceChildren(node);}
export function setTheme(name){document.documentElement.dataset.theme=name;import('./core/store.js').then(({store})=>{store.state.prefs.theme=name;store.save();store.emit('change');});}
export function openAssistant(context){if(context)sessionStorage.setItem('studyx.ai.context',typeof context==='string'?context:JSON.stringify(context));navigate('/ia');}
export const openAiPanel=openAssistant;
