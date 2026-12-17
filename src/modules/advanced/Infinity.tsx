import { useState } from 'react';
import { Link } from 'react-router-dom';
import { closestScale, scaleBounds, scaleObjects, sphereRatio } from './engine';
import { convertLength, type LengthUnit } from './units';
import { loadSaved } from './storage';
import { BrainLink, fold, metric, Range, SaveButton, scientific, Workspace } from './ui';

const first = scaleObjects[4];
const validId = (id:unknown): id is string => scaleObjects.some(object => object.id === id);

export default function Infinity() {
  const [selected,setSelected] = useState(() => loadSaved('infinity',validId,first.id));
  const [other,setOther] = useState('sun');
  const current = scaleObjects.find(object => object.id === selected) ?? first;
  const compared = scaleObjects.find(object => object.id === other) ?? first;
  const [exponent,setExponent] = useState(() => Math.log10(current.metres));
  const [query,setQuery] = useState('');
  const [unit,setUnit] = useState<LengthUnit>('m');
  function choose(id:string) {
    const object = scaleObjects.find(item => item.id === id);
    if (!object) return;
    setSelected(id);
    setExponent(Math.log10(object.metres));
  }
  const pos = (length:number) => (Math.log10(length)-scaleBounds.min) / (scaleBounds.max-scaleBounds.min)*100;
  const matches = scaleObjects.filter(item => fold(item.name).includes(fold(query)));
  return <Workspace scene={<div className="ad-scale">
    <h2>De la matière aux galaxies</h2>
    <div className="ad-ruler" aria-label="Axe logarithmique des longueurs">
      <div className="ad-ruler-track" />
      {scaleObjects.map((item,index) => <button key={item.id} type="button" className="ad-scale-dot"
        style={{left:`${pos(item.metres)}%`,top:index % 2 ? '52%' : '46%'}} aria-label={item.name} aria-pressed={selected === item.id}
        title={item.name} onClick={() => choose(item.id)} />)}
      <div className="ad-ruler-ticks"><span>10⁻¹⁸ m</span><span style={{left:`${pos(1)}%`}}>10⁰ m</span><span>10²⁷ m</span></div>
    </div>
    <Range name="Exposant de l’échelle" min={scaleBounds.min} max={scaleBounds.max} step={.1} value={exponent} set={value => {
      setExponent(value); setSelected(closestScale(value).id);
    }} />
    <p>Position du curseur <strong>{scientific.format(10 ** exponent)} m</strong>. Objet le plus proche <strong>{current.name}</strong>.</p>
    <div className="ad-scale-comparison" aria-label="Comparaison logarithmique">
      {[current,compared].map((object,index) => <div key={index}><span>{object.name}</span>
        <div className="ad-compare-track"><span style={{width:`${pos(object.metres)}%`}} /></div>
        <strong>{scientific.format(object.metres)} m</strong>
      </div>)}
    </div>
    <p>Les barres sont logarithmiques. Rapport de la première longueur à la seconde <strong>{scientific.format(sphereRatio(current.metres,compared.metres))}</strong>.</p>
    <p><small>Les repères comparent des dimensions caractéristiques. Un rayon et un diamètre sont distingués dans leurs fiches.</small></p>
  </div>}><h2>{current.name}</h2><p>{current.metric}</p>
    <p><strong>{scientific.format(convertLength(current.metres,'m',unit))} {unit}</strong> · log₁₀ ≈ {metric.format(Math.log10(current.metres))}</p>
    <label>Rechercher un objet<input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
    {query.trim() && (matches.length ? <ul>{matches.map(item => <li key={item.id}><button className="btn btn-soft" type="button" onClick={()=>choose(item.id)}>{item.name}</button></li>)}</ul> : <p>Aucun objet trouvé.</p>)}
    <label>Unité d’affichage<select aria-label="Unité d’affichage" value={unit} onChange={event=>setUnit(event.target.value as LengthUnit)}>
      {(['nm','µm','m','km','UA'] as const).map(item=><option key={item}>{item}</option>)}
    </select></label>
    <label>Comparer avec<select aria-label="Comparer avec" value={other} onChange={event => setOther(event.target.value)}>
      {scaleObjects.map(object => <option key={object.id} value={object.id}>{object.name}</option>)}
    </select></label>
    <div className="ad-actions"><BrainLink lesson={current.lesson}/>{current.route && <Link className="btn btn-soft" to={current.route}>Explorer ce repère</Link>}</div>
    <a href={current.source}>Source de la dimension</a>
    <SaveButton id="infinity" value={selected}/>
  </Workspace>;
}
