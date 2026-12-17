import { lazy, Suspense } from 'react';
import { NavLink, Link, useParams } from 'react-router-dom';
import { Atom, BookOpen, Box, FlaskConical, GitBranch, Hourglass, Orbit, TreePine, Wind } from 'lucide-react';
import { PageHeader } from '../../arena/shared/components/ui';
import '../exploration-shared/exploration.css';
import './advanced.css';

const modules = [
  {id:'',name:'Infinity',subtitle:'Compare les dimensions, du proton à la Voie lactée.',icon:Orbit,Page:lazy(()=>import('./Infinity'))},
  {id:'anatomy',name:'Anatomy',subtitle:'Explore les structures qui interviennent dans la respiration.',icon:Wind,Page:lazy(()=>import('./Models').then(m=>({default:m.Anatomy})))},
  {id:'quantum',name:'Quantum',subtitle:'Retrouve les 118 éléments par symbole, période et famille.',icon:Atom,Page:lazy(()=>import('./ReferenceModules').then(m=>({default:m.Quantum})))},
  {id:'dimension',name:'Dimension',subtitle:'Construis un triangle en déplaçant ses points dans l’espace.',icon:Box,Page:lazy(()=>import('./Models').then(m=>({default:m.Dimension})))},
  {id:'genesis',name:'Genesis',subtitle:'Observe une population virtuelle dans un milieu aux ressources limitées.',icon:TreePine,Page:lazy(()=>import('./Experiments').then(m=>({default:m.Genesis})))},
  {id:'chronos',name:'Chronos',subtitle:'Explore deux lieux de Rome antique à partir de plans pédagogiques.',icon:Hourglass,Page:lazy(()=>import('./ReferenceModules').then(m=>({default:m.Chronos})))},
  {id:'sandbox',name:'Sandbox',subtitle:'Observe l’énergie d’une masse oscillant au bout d’un ressort.',icon:FlaskConical,Page:lazy(()=>import('./Experiments').then(m=>({default:m.Sandbox})))},
  {id:'flow',name:'Flow',subtitle:'Assemble un programme numérique et déroule ses étapes.',icon:GitBranch,Page:lazy(()=>import('./Flow'))},
  {id:'library',name:'Library',subtitle:'Importe un PDF et reprends sa lecture dans le lecteur local.',icon:BookOpen,Page:lazy(()=>import('./Library'))},
] as const;

export default function AdvancedPage() {
  const {module} = useParams();
  const selected = modules.find(item=>item.id===(module??''));
  return <div className="ad-suite">
    <PageHeader title={selected?'STUDYX '+selected.name:'Atelier introuvable'} description={selected?.subtitle}
      actions={<Link className="btn btn-soft" to="/brain/universe">Brain Universe</Link>}/>
    <nav className="ad-nav" aria-label="Ateliers STUDYX Infinity">{modules.map(({id,name,icon:Icon})=><NavLink end key={name}
      to={id?'/infinity/'+id:'/infinity'}><Icon size={16} aria-hidden="true"/>{name}</NavLink>)}</nav>
    {selected?<Suspense fallback={<p role="status">Chargement de l’atelier…</p>}><selected.Page/></Suspense>:<Link to="/infinity">Revenir à Infinity</Link>}
  </div>;
}
