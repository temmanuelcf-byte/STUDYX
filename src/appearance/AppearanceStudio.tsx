import React from 'react';
import {Sparkles,RotateCcw} from 'lucide-react';
import {store} from '../legacy/core/store.js';
import {presets,appearanceSettings} from './presets.mjs';
export default function AppearanceStudio(){
 const value=appearanceSettings(store.state.prefs.appearance);
 const set=(patch:object)=>store.set('prefs.appearance',{...value,...patch});
 return <section className="panel appearance-studio" aria-labelledby="appearance-title">
 <div className="appearance-heading"><div><span className="eyebrow">TON AMBIANCE</span><h2 id="appearance-title">Studio d’apparence</h2></div><Sparkles aria-hidden="true" size={23}/></div>
 <p>Choisis une palette. Le mode clair ou sombre reste réglable dans Apparence & confort.</p>
 <div className="appearance-presets" role="group" aria-label="Palettes d’apparence">{presets.map(p=><button key={p.id} type="button" aria-pressed={value.preset===p.id} onClick={()=>{set({preset:p.id});store.set('prefs.accent',p.accent)}}><span className="appearance-swatch" style={{background:`linear-gradient(135deg,${p.start},${p.end})`}}><i style={{background:p.accent}}/></span><span>{p.name}</span></button>)}</div>
 <label className="settings-field">Flou des surfaces : {value.glass} px<input aria-label="Flou des surfaces" type="range" min="0" max="30" value={value.glass} onChange={e=>set({glass:Number(e.target.value)})}/></label>
 <label className="settings-field">Arrondi des cartes : {value.radius} px<input aria-label="Arrondi des cartes" type="range" min="12" max="32" value={value.radius} onChange={e=>set({radius:Number(e.target.value)})}/></label>
 <label className="appearance-check"><input type="checkbox" checked={value.wallpaper} onChange={e=>set({wallpaper:e.target.checked})}/>Fond coloré de la palette</label>
 <label className="appearance-check"><input type="checkbox" checked={!!store.state.prefs.reduceTransparency} onChange={e=>store.set('prefs.reduceTransparency',e.target.checked)}/>Surfaces opaques, sans transparence</label>
 <button className="secondary" onClick={()=>{store.set('prefs.appearance',{preset:'ocean',glass:18,radius:22,wallpaper:false});store.set('prefs.reduceTransparency',false);store.set('prefs.accent','#1674c4')}}><RotateCcw size={15}/>Réinitialiser l’apparence</button>
 </section>
}
