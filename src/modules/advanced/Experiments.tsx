import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { writeFileDownload, toCsv } from '../../arena/shared/utils/download';
import { measures, population, spring } from './engine';
import { loadSaved } from './storage';
import { BrainLink, metric, Range, SaveButton, Workspace } from './ui';

function useClock(max:number, speed:number) {
  const [time,setTime]=useState(0);
  const [playing,setPlaying]=useState(false);
  const running=playing&&time<max;
  useEffect(()=>{
    if(!running)return;
    const token=window.setInterval(()=>{
      if(!document.hidden)setTime(value=>Math.min(max,value+speed/20));
    },50);
    return ()=>window.clearInterval(token);
  },[max,running,speed]);
  return {time,playing:running,toggle:()=>{if(time>=max)setTime(0);setPlaying(!playing||time>=max);},
    seek:(value:number)=>{setPlaying(false);setTime(value);},reset:()=>{setPlaying(false);setTime(0);}};
}

function Plot({values,xLabel,yLabel,time,max}: {values:readonly number[];xLabel:string;yLabel:string;time:number;max:number}) {
  const min=Math.min(0,...values);
  const peak=Math.max(0,...values);
  const point=(v:number)=>145-(v-min)/Math.max(1e-6,peak-min)*122;
  return <svg viewBox="0 0 480 196" role="img" aria-label={`Graphique ${yLabel} en fonction de ${xLabel}`} className="ad-chart">
    <path d="M56 19V145H460" fill="none" stroke="currentColor" opacity=".55"/>
    <text x="60" y="15" fill="currentColor">{yLabel}</text><text x="458" y="178" textAnchor="end" fill="currentColor">{xLabel}</text>
    <text x="51" y="145" textAnchor="end" fill="currentColor">{metric.format(min)}</text><text x="51" y="26" textAnchor="end" fill="currentColor">{metric.format(peak)}</text>
    <text x="56" y="165" fill="currentColor">0</text><text x="458" y="165" textAnchor="end" fill="currentColor">{max}</text>
    <polyline fill="none" stroke="#9965f1" strokeWidth="3" points={values.map((v,i)=>`${56+404*i/(values.length-1)},${point(v)}`).join(' ')}/>
    <line x1={56+404*time/max} x2={56+404*time/max} y1="20" y2="145" stroke="#08b0d1" strokeWidth="2"/>
  </svg>;
}

type Ecosystem={initial:number;capacity:number;growth:number};
const defaultEco:Ecosystem={initial:12,capacity:90,growth:.18};
const isBound=(value:unknown,min:number,max:number):value is number=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
const isEco=(value:unknown):value is Ecosystem=>{
  if(!value||typeof value!=='object')return false;
  const state=value as Partial<Ecosystem>;
  return isBound(state.initial,0,150)&&isBound(state.capacity,10,160)&&isBound(state.growth,.02,.4);
};

export function Genesis() {
  const [config,setConfig]=useState(()=>loadSaved('genesis',isEco,defaultEco));
  const clock=useClock(50,5);
  const experiment=population(config.initial,config.capacity,config.growth);
  const state=experiment.evaluate(clock.time);
  const samples=measures(experiment,50,1);
  return <Workspace scene={<><h2>Une population et ses ressources</h2>
    <Plot values={samples.map(row=>row.population)} xLabel="Temps (jours)" yLabel="Population (individus)" time={clock.time} max={50}/>
    <p>Jour {metric.format(clock.time)} · Estimation <strong>{metric.format(state.population)} individus</strong></p>
    <div className="ad-actions"><button className="btn btn-primary" type="button" onClick={clock.toggle}>{clock.playing?'Pause':'Démarrer'}</button>
      <button className="btn btn-soft" type="button" onClick={clock.reset}>Réinitialiser</button>
      <button className="btn btn-soft" type="button" onClick={()=>writeFileDownload(toCsv(samples),'studyx-genesis.csv','text/csv')}>Exporter les mesures</button></div>
    <Range name="Jour simulé" min={0} max={50} step={.5} set={clock.seek} value={clock.time}/>
  </>}><h2>Capacité du milieu</h2><p>Que devient une population initialement plus nombreuse que la capacité du milieu ?</p>
    <Range name="Population initiale" value={config.initial} min={0} max={150} set={initial=>setConfig(old=>({...old,initial}))}/>
    <Range name="Capacité du milieu" value={config.capacity} min={10} max={160} set={capacity=>setConfig(old=>({...old,capacity}))}/>
    <Range name="Taux de croissance" value={config.growth} min={.02} max={.4} step={.01} unit="j⁻¹" set={growth=>setConfig(old=>({...old,growth}))}/>
    <details><summary>Conclusion et limites</summary><p>Dans le modèle logistique, une population positive tend vers la capacité du milieu. Si elle la dépasse au départ, elle décroît. Le milieu et le taux restent constants. Les valeurs sont simulées, avec une population représentée en continu.</p></details>
    <div className="ad-actions"><BrainLink lesson="svt-04"/><Link className="btn btn-soft" to="/atlas-monde?tab=terre">STUDYX Atlas</Link></div>
    <SaveButton id="genesis" value={config}/>
  </Workspace>;
}

type SpringSetup={mass:number;stiffness:number;amplitude:number};
const defaultSpring:SpringSetup={mass:1,stiffness:10,amplitude:.35};
const isSpring=(value:unknown):value is SpringSetup=>{
  if(!value||typeof value!=='object')return false;
  const state=value as Partial<SpringSetup>;
  return isBound(state.mass,.25,5)&&isBound(state.stiffness,2,40)&&isBound(state.amplitude,.05,.8);
};

export function Sandbox() {
  const [config,setConfig]=useState(()=>loadSaved('sandbox',isSpring,defaultSpring));
  const clock=useClock(12,1);
  const experiment=spring(config.mass,config.stiffness,config.amplitude);
  const data=experiment.evaluate(clock.time);
  const rows=measures(experiment,12,.1);
  const x=263+190*data.x;
  return <Workspace scene={<><h2>Masse et ressort horizontal</h2>
    <svg viewBox="0 0 480 105" role="img" aria-label="Masse en mouvement sur un ressort" className="ad-spring">
      <path d="M24 18V82 M25 78H458" stroke="currentColor" opacity=".6" strokeWidth="2" fill="none"/>
      <polyline points={Array.from({length:16},(_,i)=>`${27+(x-50)*i/15},${i===0||i===15?51:51+(i%2?7:-7)}`).join(' ')} stroke="#9965f1" strokeWidth="2.5" fill="none"/>
      <rect x={x-23} y="32" width="46" height="46" rx="6" fill="#08b0d1"/>
    </svg>
    <Plot values={rows.map(row=>row.x)} xLabel="Temps (s)" yLabel="Position (m)" time={clock.time} max={12}/>
    <p>Position {metric.format(data.x)} m · Vitesse {metric.format(data.speed)} m/s</p>
    <p>Énergie cinétique {metric.format(data.kinetic)} J · Énergie du ressort {metric.format(data.potential)} J · Total <strong>{metric.format(data.kinetic+data.potential)} J</strong></p>
    <div className="ad-actions"><button className="btn btn-primary" type="button" onClick={clock.toggle}>{clock.playing?'Pause':'Démarrer'}</button>
      <button className="btn btn-soft" type="button" onClick={clock.reset}>Réinitialiser</button>
      <button className="btn btn-soft" type="button" onClick={()=>writeFileDownload(toCsv(rows),'studyx-ressort.csv','text/csv')}>Exporter les mesures</button></div>
    <Range name="Temps simulé" value={clock.time} set={clock.seek} min={0} max={12} step={.05} unit="s"/>
  </>}><h2>Conservation de l’énergie</h2>
    <p>Déplace la masse puis observe les échanges entre énergie cinétique et énergie du ressort.</p>
    <Range name="Masse" unit="kg" value={config.mass} min={.25} max={5} step={.25} set={mass=>setConfig(old=>({...old,mass}))}/>
    <Range name="Raideur" unit="N/m" value={config.stiffness} min={2} max={40} set={stiffness=>setConfig(old=>({...old,stiffness}))}/>
    <Range name="Amplitude" unit="m" value={config.amplitude} min={.05} max={.8} step={.05} set={amplitude=>setConfig(old=>({...old,amplitude}))}/>
    <details><summary>Équations et correction</summary><p>x(t) = A cos(√(k/m) t). Le ressort est idéal et les frottements sont absents. L’énergie totale vaut kA²/2 et reste constante.</p></details>
    <div className="ad-actions"><BrainLink lesson="pc-complement-10"/><Link className="btn btn-soft" to="/infinity/dimension">Construction géométrique</Link></div>
    <SaveButton id="sandbox" value={config}/>
  </Workspace>;
}
