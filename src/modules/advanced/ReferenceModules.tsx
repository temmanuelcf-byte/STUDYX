import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CAT_LABEL, ELEMENTS } from '../../legacy/data/references.js';
import { loadSaved } from './storage';
import { BrainLink, fold, SaveButton, Workspace } from './ui';

type Element = [number,string,string,number,keyof typeof CAT_LABEL,number,number];
const elements=ELEMENTS as Element[];
const isAtomicNumber=(value:unknown):value is number=>typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=elements.length;

export function Quantum() {
  const [atomicNumber,setAtomicNumber]=useState(()=>loadSaved('quantum',isAtomicNumber,1));
  const [query,setQuery]=useState('');
  const [family,setFamily]=useState('');
  const selected=elements[atomicNumber-1];
  const entries=elements.filter(([number,symbol,name,,category])=>
    (!family||category===family)&&(!query.trim()||fold(`${number} ${symbol} ${name}`).includes(fold(query.trim()))));
  const filtered=!!query.trim()||!!family;
  return <Workspace scene={<><h2>Tableau périodique</h2>
    <div className="ad-periodic-scroll" tabIndex={0} role="region" aria-label="Tableau des éléments défilable">
      <div className={filtered?'ad-periodic ad-periodic-filtered':'ad-periodic'}>
        {entries.map(([z,symbol,name,,category,period,group])=>{
          const series=category==='ln'||category==='an';
          const style=filtered?undefined:{gridColumn:series?z-(category==='ln'?57:89)+3:group,gridRow:series?(category==='ln'?8:9):period};
          return <button key={z} style={style} type="button" className="ad-element" aria-pressed={z===atomicNumber}
            onClick={()=>setAtomicNumber(z)} aria-label={`${z} ${symbol}, ${name}`} title={name}><small>{z}</small>{' '}<strong>{symbol}</strong></button>;
        })}
      </div>
    </div><p>{entries.length} élément{entries.length===1?'':'s'} affiché{entries.length===1?'':'s'} sur {elements.length}.</p>
  </>}><h2>{selected[2]} · {selected[1]}</h2>
    <dl><div><dt>Numéro atomique</dt><dd>{atomicNumber}</dd></div><div><dt>Protons</dt><dd>{atomicNumber}</dd></div>
      <div><dt>Électrons de l’atome neutre</dt><dd>{atomicNumber}</dd></div><div><dt>Période</dt><dd>{selected[5]}</dd></div>
      <div><dt>Famille (catalogue STUDYX)</dt><dd>{CAT_LABEL[selected[4]]}</dd></div></dl>
    <label>Rechercher un élément<input aria-label="Rechercher un élément" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Nom, symbole ou numéro"/></label>
    <label>Famille<select aria-label="Famille" value={family} onChange={event=>setFamily(event.target.value)}>
      <option value="">Toutes les familles</option>{Object.entries(CAT_LABEL).map(([id,name])=><option key={id} value={id}>{name}</option>)}
    </select></label>
    <BrainLink lesson="pc-05"/><a href="https://iupac.org/what-we-do/periodic-table-of-elements/">Tableau de référence IUPAC</a>
    <SaveButton id="quantum" value={atomicNumber}/>
  </Workspace>;
}

const scenes = [
  {id:'forum',title:'Le Forum romain',period:'République et Empire',site:'Rome',tags:['Espace public','Monuments civiques','Axes de circulation'],
    text:'La vallée du Forum accueille des activités politiques, judiciaires, religieuses et commerciales. Les monuments visibles aujourd’hui correspondent à des phases différentes de l’histoire du site.',
    source:'https://www.britannica.com/topic/Roman-Forum',lens:'Le plan illustre des fonctions de l’espace public. Les monuments et espacements sont schématiques.'},
  {id:'colossee',title:'Le Colisée',period:'Iᵉʳ siècle apr. J.-C.',site:'Rome',tags:['Arène','Gradins','Circulation annulaire'],
    text:'L’amphithéâtre flavien est inauguré en 80 apr. J.-C., sous Titus. Il accueille des spectacles publics. L’arène se trouve au centre et les gradins s’organisent autour d’elle.',
    source:'https://colosseo.it/en/area/the-colosseum/',lens:'La vue de dessus montre le principe d’organisation. Les accès et les sièges n’y sont pas relevés.'},
] as const;
type Site=typeof scenes[number]['id'];
const validScene=(value:unknown):value is Site=>scenes.some(scene=>scene.id===value);
export function Chronos() {
  const [id,setId]=useState(()=>loadSaved('chronos',validScene,'forum'));
  const [marker,setMarker]=useState(0);
  const scene=scenes.find(item=>item.id===id)??scenes[0];
  return <Workspace scene={<><h2>{scene.title}</h2><p>{scene.site} · {scene.period}</p>
    <svg viewBox="0 0 540 330" className="ad-history" role="img" aria-label={`Schéma interprétatif : ${scene.title}`}>
      {id==='forum'?<>
        <path d="M56 228L478 211L462 240L73 262Z" fill={marker===2?'#08b0d1':'#706a84'}/>
        <rect x="139" y="106" width="270" height="93" fill={marker===0?'#08b0d1':'#b89ce4'} rx="7"/>
        {[150,254,358].map(x=><rect key={x} x={x} y="61" width="57" height="30" fill={marker===1?'#08b0d1':'#dfccbd'} rx="3"/>)}
      </>:<>
        <ellipse cx="270" cy="158" rx="186" ry="104" fill={marker===2?'#08b0d1':'#706a84'}/>
        <ellipse cx="270" cy="158" rx="148" ry="82" fill={marker===1?'#08b0d1':'#c3a9ed'}/>
        <ellipse cx="270" cy="158" rx="94" ry="52" fill={marker===0?'#08b0d1':'#dfccbd'}/>
      </>}
      <text x="270" y="305" textAnchor="middle" fill="#edf3eb" fontSize="18">{scene.tags[marker]}</text>
    </svg>
    <div className="ad-actions">{scene.tags.map((tag,index)=><button type="button" key={tag} className="btn btn-soft"
      aria-pressed={marker===index} onClick={()=>setMarker(index)}>{tag}</button>)}</div>
    <p>{scene.lens}</p>
  </>}><h2>Rome antique</h2><p>{scene.text}</p>
    {scenes.map(item=><button type="button" key={item.id} className="btn btn-soft" aria-pressed={item.id===id} onClick={()=>{setId(item.id);setMarker(0);}}>{item.title}</button>)}
    <a href={scene.source}>{id==='forum'?'Encyclopædia Britannica':'Parc archéologique du Colisée'}</a>
    <BrainLink lesson="hg-03"/><Link className="btn btn-soft" to="/atlas-monde?tab=histoire">Frise de STUDYX Atlas</Link>
    <SaveButton id="chronos" value={id}/>
  </Workspace>;
}
