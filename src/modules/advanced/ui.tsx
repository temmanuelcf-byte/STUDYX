import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { persist } from './storage';

export const metric = new Intl.NumberFormat('fr-FR', {maximumFractionDigits:3});
export const scientific = new Intl.NumberFormat('fr-FR', {notation:'scientific', maximumSignificantDigits:4});
export const fold = (text:string) => text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('fr');

export function BrainLink({lesson}: {lesson:string}) {
  return <Link className="btn btn-soft" to={`/brain/universe?concept=${encodeURIComponent('lesson:' + lesson)}`}>Ouvrir dans Brain</Link>;
}

export function Workspace({scene, children}: {scene:ReactNode;children:ReactNode}) {
  return <div className="ad-workspace"><section className="ad-scene">{scene}</section><aside className="ad-inspector">{children}</aside></div>;
}

export function Range({name,value,min,max,step=1,set,unit}: {name:string;value:number;min:number;max:number;step?:number;set:(value:number)=>void;unit?:string}) {
  return <label className="ad-range"><span>{name}</span><output>{metric.format(value)}{unit ? ' '+unit : ''}</output>
    <input aria-label={name} type="range" min={min} max={max} step={step} value={value} onChange={(event) => set(Number(event.target.value))} /></label>;
}

export function SaveButton<T>({id,value}: {id:string;value:T}) {
  const [status,setStatus] = useState('');
  const [saving,setSaving] = useState(false);
  return <div className="ad-actions"><button className="btn btn-soft" type="button" disabled={saving} onClick={async () => {
    setSaving(true);
    try { setStatus(await persist(id,value) ? 'Enregistré sur cet appareil.' : 'Enregistrement indisponible.'); }
    catch { setStatus('Enregistrement indisponible.'); }
    finally { setSaving(false); }
  }}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>{status && <span role="status">{status}</span>}</div>;
}
