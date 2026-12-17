import { lazy, Suspense, useState, type ReactNode } from 'react';
import { WebGLStage } from '../exploration-shared/WebGLStage';
import { triangle, type Point3 } from './engine';
import type { Organ } from './Scenes';
import { loadSaved } from './storage';
import { BrainLink, metric, Range, SaveButton, Workspace } from './ui';

const AnatomyScene=lazy(()=>import('./Scenes').then(m=>({default:m.AnatomyScene})));
const DimensionScene=lazy(()=>import('./Scenes').then(m=>({default:m.DimensionScene})));
const isOrgan=(value:unknown):value is Organ=>value==='trachea'||value==='lungs'||value==='diaphragm';
const parts:Record<Organ,{name:string;description:string}>={
  trachea:{name:'Trachée et bronches',description:'La trachée conduit l’air vers les deux bronches principales, qui se ramifient dans les poumons.'},
  lungs:{name:'Poumons',description:'Les échanges d’oxygène et de dioxyde de carbone avec le sang se font au niveau des alvéoles.'},
  diaphragm:{name:'Diaphragme',description:'À l’inspiration, ce muscle se contracte et s’abaisse, ce qui augmente le volume de la cage thoracique.'},
};
function Viewer({label,children,fallback}: {label:string;children:ReactNode;fallback:ReactNode}) {
  const [mode,setMode]=useState(true);
  return <><div className="ad-actions">
    <button className="btn btn-soft" aria-pressed={mode} type="button" onClick={()=>setMode(true)}>Vue 3D</button>
    <button className="btn btn-soft" aria-pressed={!mode} type="button" onClick={()=>setMode(false)}>Vue 2D</button>
  </div><WebGLStage label={label} fallback={fallback}>{mode?<Suspense fallback={<p role="status">Chargement de la scène…</p>}>{children}</Suspense>:fallback}</WebGLStage></>;
}

export function Anatomy() {
  const [selected,setSelected]=useState<Organ>(()=>loadSaved('anatomy',isOrgan,'lungs'));
  const [volume,setVolume]=useState(0);
  const [isolated,setIsolated]=useState(false);
  const visible=(id:Organ)=>!isolated||id===selected;
  const color=(id:Organ,base:string)=>selected===id?'#32c4e0':base;
  const fallback=<svg viewBox="0 0 360 270" className="ad-svg" role="img" aria-label="Schéma respiratoire de face">
    {visible('trachea')&&<path d="M180 24 V90 L125 130 M180 90 L235 130" fill="none" stroke={color('trachea','#dfccb2')} strokeWidth="13"/>}
    {visible('lungs')&&[114,246].map(x=><ellipse key={x} cx={x} cy={151} rx={42+volume*8} ry={62+volume*8} fill={color('lungs','#ca8196')}/>)}
    {visible('diaphragm')&&<path d={`M63 ${225+volume*15} Q180 ${190+volume*32} 297 ${225+volume*15}`} stroke={color('diaphragm','#9676c0')} strokeWidth="12" fill="none"/>}
  </svg>;
  return <Workspace scene={<Viewer label="Modèle respiratoire" fallback={fallback}><AnatomyScene volume={volume} selected={selected} select={setSelected} isolated={isolated}/></Viewer>}>
    <h2>{parts[selected].name}</h2><p>{parts[selected].description}</p>
    <div className="ad-actions">{Object.entries(parts).map(([id,part])=><button key={id} type="button" className="btn btn-soft"
      aria-pressed={selected===id} onClick={()=>{if(isOrgan(id))setSelected(id);}}>{part.name}</button>)}</div>
    <label><input type="checkbox" checked={isolated} onChange={event=>setIsolated(event.target.checked)}/> Isoler la structure</label>
    <Range name="Phase d’inspiration" value={volume} set={setVolume} min={0} max={1} step={.05}/>
    <p>Modèle schématique original. Les formes, la déformation et les proportions servent à expliquer le mouvement respiratoire.</p>
    <BrainLink lesson="svt-complement-05"/>
    <a href="https://openstax.org/books/anatomy-and-physiology-2e/pages/22-3-the-process-of-breathing">Source OpenStax</a>
    <SaveButton id="anatomy" value={selected}/>
  </Workspace>;
}

const defaultPoint: Point3=[1,1,2];
const isPoint=(value:unknown):value is Point3=>Array.isArray(value)&&value.length===3&&value.every(n=>Number.isFinite(n)&&Math.abs(n)<=5);
type Construction = {point:Point3;length:number};
const isConstruction=(value:unknown):value is Construction=>{
  if(!value||typeof value!=='object')return false;
  const {point,length}=value as Partial<Construction>;
  return isPoint(point)&&typeof length==='number'&&Number.isFinite(length)&&length>=1&&length<=5;
};
export function Dimension() {
  const [saved]=useState(()=>loadSaved('dimension',isConstruction,{point:defaultPoint,length:3}));
  const [point,setPoint]=useState(saved.point);
  const [length,setLength]=useState(saved.length);
  const a:Point3=[0,0,0], b:Point3=[length,0,0];
  const points=[a,b,point];
  const data=triangle(a,b,point);
  const project=([x,y,z]:Point3)=>[150+x*24-z*12,170-y*20-z*13];
  const fallback=<svg className="ad-svg" viewBox="0 0 360 300" role="img" aria-label="Projection du triangle">
    <polygon points={points.map(p=>project(p).join(',')).join(' ')} fill="#886bc8" stroke="#dfccff" strokeWidth="2"/>
    {points.map((p,i)=>{const [x,y]=project(p);return <g key={i}><circle cx={x} cy={y} r={4} fill="#32c4e0"/><text x={x+6} y={y-5} fill="#edf3eb">{'ABC'[i]}</text></g>;})}
  </svg>;
  return <Workspace scene={<Viewer label="Construction géométrique" fallback={fallback}><DimensionScene points={points}/></Viewer>}>
    <h2>Construire un triangle dans l’espace</h2>
    <Range name="Abscisse de B" value={length} set={setLength} min={1} max={5} step={.25}/>
    {(['X','Y','Z'] as const).map((axis,i)=><Range key={axis} name={`Coordonnée ${axis} de C`} value={point[i]} min={-5} max={5} step={.25} set={value=>setPoint(old=>i===0?[value,old[1],old[2]]:i===1?[old[0],value,old[2]]:[old[0],old[1],value])}/>)}
    <p>Aire calculée <strong>{metric.format(data.area)} u²</strong></p>
    <p>AB {metric.format(data.sides[0])} u · AC {metric.format(data.sides[1])} u · BC {metric.format(data.sides[2])} u</p>
    {data.area<1e-10&&<p role="status">Les trois points sont alignés ou confondus.</p>}
    <BrainLink lesson="math-09"/><SaveButton id="dimension" value={{point,length}}/>
  </Workspace>;
}
