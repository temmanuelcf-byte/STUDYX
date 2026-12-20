import { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Focus, Minus, Plus, RotateCcw, Search } from 'lucide-react';
import { WebGLStage } from '../../../../modules/exploration-shared/WebGLStage';
import { mapsOfLesson } from '../../../../legacy/data/index.js';
import { useLiveQuery } from '../../../shared/hooks/useLiveQuery';
import { PageHeader } from '../../../shared/components/ui';
import { writeFileDownload } from '../../../shared/utils/download';
import { baseGraph, simulationLinks, universeSubjects, universeCourses } from './catalog';
import { focusIds, indexGraph, layoutGraph, searchGraph, type EdgeKind, type Point } from './engine';
import { readUniverse } from './repository';
import GraphDiagram from './GraphDiagram';
import { nodeColor } from './visual';
import UniverseBuilder from './UniverseBuilder';
import '../../../../modules/exploration-shared/exploration.css';
import './universe.css';

const UniverseScene = lazy(() => import('./UniverseScene'));
const origin: Point = [0, 0, 0];
const number = new Intl.NumberFormat('fr-FR');
const labels: Record<EdgeKind, string> = { belongs: 'Appartenance', applies: 'Application', prerequisite: 'Prérequis', related: 'Relation' };
const initial = {graph: baseGraph, mastery: new Map(), mistakes: new Map()};

export default function UniversePage() {
  const [params, setParams] = useSearchParams();
  const [subject, setSubject] = useState('');
  const [mode, setMode] = useState<'3d' | '2d'>('3d');
  const [query, setQuery] = useState('');
  const [depth, setDepth] = useState(0);
  const [distance, setDistance] = useState(155);
  const [angle, setAngle] = useState(0);
  const [target, setTarget] = useState('');
  const [hover, setHover] = useState('');
  const [links, setLinks] = useState(true);
  const {data, loading, error, reload} = useLiveQuery(readUniverse, [], initial);
  const {graph, mastery, mistakes} = data;
  const index = useMemo(() => indexGraph(graph), [graph]);
  const points = useMemo(() => layoutGraph(graph.nodes), [graph.nodes]);
  const selected = index.nodes.get(params.get('concept') ?? '');
  const activeId = selected?.id ?? '';
  const shown = useMemo(() => {
    const branch = activeId && depth > 0 ? focusIds(index, activeId, depth) : null;
    const nodes = graph.nodes.filter(node => branch ? branch.has(node.id) : !subject || node.subjectId === subject);
    const ids = new Set(nodes.map(node => node.id));
    return {nodes, edges: graph.edges.filter(edge => ids.has(edge.from) && ids.has(edge.to))};
  }, [activeId, depth, graph, index, subject]);
  const matches = useMemo(() => searchGraph(query.trim() ? graph.nodes : shown.nodes, query, 20), [graph.nodes, query, shown.nodes]);
  const relationRows = selected ? index.neighbors.get(selected.id) ?? [] : [];
  const score = selected ? mastery.get(selected.id) : undefined;
  const pendingMistakes = selected ? mistakes.get(selected.id) ?? 0 : 0;
  const courseId = selected?.chapterIds.find(id => universeCourses.some(course => course.id === id));
  const hovered = index.nodes.get(hover);
  const topics = useMemo(() => graph.nodes.filter(node => node.kind === 'concept').length, [graph.nodes]);

  function select(id: string, recenter = false) {
    setParams({concept: id}, {replace: true});
    if (recenter) {
      const node = index.nodes.get(id);
      if (node && subject && node.subjectId !== subject) setSubject('');
      setTarget(id);
      setDistance(node?.kind === 'subject' ? 45 : 30);
    }
  }
  function changeSubject(id: string) {
    setSubject(id);
    setDepth(0);
    setTarget(id ? 'subject:' + id : '');
    setDistance(id ? 46 : 155);
    setAngle(0);
  }
  function reset() {
    setTarget(subject ? 'subject:' + subject : '');
    setDistance(subject ? 46 : 155);
    setDepth(0);
    setAngle(0);
  }
  function exportGraph() {
    const output = {schemaVersion: 1, nodes: shown.nodes, edges: shown.edges};
    writeFileDownload(JSON.stringify(output, null, 2), 'studyx-brain.json', 'application/json');
  }

  const scene = { nodes: shown.nodes, edges: shown.edges, points, selected: activeId, select,
    hover: setHover, center: points.get(target) ?? origin, distance, angle, showLinks: links };
  const alternative = <div className="brain-fallback">
    <p>Vue 2D disponible. La liste permet aussi d’explorer les connaissances au clavier.</p>
    <GraphDiagram {...scene} />
  </div>;

  return <div className="brain-universe">
    <PageHeader title="Brain Universe" description="Explore les matières, relie les notions et retrouve leurs ressources."
      actions={<Link className="btn btn-soft" to="/brain">Éditeur Brain</Link>} />
    <div className="brain-toolbar">
      <label>Matière<select aria-label="Matière" value={subject} onChange={event => changeSubject(event.target.value)}>
        <option value="">Toutes les matières</option>
        {universeSubjects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      <div className="brain-toolbar-actions" role="group" aria-label="Mode d’affichage">
        <button className="btn btn-soft" type="button" aria-pressed={mode === '3d'} onClick={() => setMode('3d')}>Vue 3D</button>
        <button className="btn btn-soft" type="button" aria-pressed={mode === '2d'} onClick={() => setMode('2d')}>Vue 2D</button>
        <button className="btn btn-soft" type="button" onClick={exportGraph}><Download size={16}/>Exporter la vue</button>
      </div>
      <p className="brain-count">{number.format(shown.nodes.length)} nœuds affichés · {number.format(shown.edges.length)} relations visibles<br/>
        {number.format(topics)} notions dans le graphe</p>
    </div>
    {error && <p role="alert">Les données locales sont indisponibles. <button className="btn btn-soft" type="button" onClick={reload}>Réessayer</button></p>}
    <div className="brain-layout">
      <div>
        <WebGLStage label="Scène Brain Universe" fallback={alternative}>
          {mode === '2d' ? <GraphDiagram {...scene} /> : <Suspense fallback={<p className="sx-explore-fallback" role="status">Chargement de la 3D…</p>}>
            <UniverseScene {...scene} />
          </Suspense>}
        </WebGLStage>
        <div className="brain-camera" aria-label="Caméra et légende">
          <button type="button" className="btn btn-soft" aria-label="Zoom avant" onClick={() => setDistance(value => Math.max(8, value / 1.3))}><Plus size={16}/></button>
          <button type="button" className="btn btn-soft" aria-label="Zoom arrière" onClick={() => setDistance(value => Math.min(290, value * 1.3))}><Minus size={16}/></button>
          {mode === '3d' && <button type="button" className="btn btn-soft" onClick={() => setAngle(value => value + Math.PI / 10)}>Tourner</button>}
          <button type="button" className="btn btn-soft" onClick={reset}><RotateCcw size={16}/>Réinitialiser</button>
          <label><input type="checkbox" checked={links} onChange={event => setLinks(event.target.checked)} /> Liaisons</label>
        </div>
        <p className="brain-legend">{hovered ? hovered.title : 'Grands points : matières. Points intermédiaires : chapitres. Petits points : notions.'}</p>
        {!subject && depth === 0 && <ul className="brain-galaxies" aria-label="Galaxies par matière">
          {shown.nodes.filter(node => node.kind === 'subject').map(node => <li key={node.id}>
            <button type="button" className="btn btn-soft" onClick={() => select(node.id, true)}>
              <span style={{background: nodeColor(node)}} aria-hidden="true"/>{node.title}
            </button>
          </li>)}
        </ul>}
      </div>
      <div className="brain-side">
        <section className="brain-panel brain-search" aria-label="Liste des connaissances">
          <label htmlFor="brain-universe-search"><Search size={16}/>Rechercher une connaissance</label>
          <input id="brain-universe-search" type="search" value={query} onChange={event => setQuery(event.target.value)} />
          {loading && <p role="status">Lecture du profil…</p>}
          <ul>{matches.map(node => <li key={node.id}><button type="button" aria-pressed={node.id === selected?.id}
            onClick={() => select(node.id, true)}>{node.title}<small>{universeSubjects.find(item => item.id === node.subjectId)?.name ?? node.subjectId}</small></button></li>)}</ul>
          {!matches.length && <p role="status">Aucune connaissance trouvée.</p>}
        </section>
        <section className="brain-panel" aria-label="Fiche et connexions">
          {selected ? <>
            <h2>{selected.title}</h2>
            <p>{selected.description || 'Sélectionne un chapitre ou une notion pour voir sa définition.'}</p>
            <p className="brain-evidence">{typeof score?.score === 'number' && score.attempts > 0 ? `Estimation Mastery : ${number.format(score.score)} % · ${score.attempts} tentative(s)` : 'Non évalué'}
              {pendingMistakes > 0 && <> · <Link to="/mistakes">{pendingMistakes} erreur(s) à revoir</Link></>}</p>
            <div className="brain-toolbar-actions">
              <button type="button" className="btn btn-soft" onClick={() => {setTarget(selected.id);setDistance(28);}}><Focus size={16}/>Centrer</button>
              <label>Isoler la branche<select aria-label="Isoler la branche" value={depth} onChange={event => {
                const value = Number(event.target.value);
                setDepth(value);
                if (value) {setTarget(selected.id);setDistance(value === 1 ? 32 : 85);}
              }}><option value={0}>Désactivé</option><option value={1}>1 degré</option><option value={2}>2 degrés</option><option value={3}>3 degrés</option></select></label>
            </div>
            {selected.resources?.filter(item=>item.type==='document'&&item.refId).map((item,i)=><p key={i}>
              <Link to={item.page?'/bibliotheque/source-'+encodeURIComponent(item.refId)+'?page='+item.page:'/ia-suite?source='+encodeURIComponent(item.refId)}>{item.label}</Link>
            </p>)}
            {courseId && <details open>
              <summary>Ressources du chapitre</summary>
              <ul><li><Link to={`/lecon/${courseId}`}>Ouvrir le cours</Link></li>
                {mapsOfLesson(courseId).map(map => <li key={map.id}><Link to={`/carte/${map.id}`}>{map.title}</Link></li>)}
                {simulationLinks[courseId]?.map(item => <li key={item.to}><Link to={item.to}>{item.label}</Link></li>)}
              </ul>
            </details>}
            <details open><summary>Relations ({relationRows.length})</summary>
              <ul className="brain-relations">{relationRows.slice(0, 35).map(edge => {
                const other = index.nodes.get(edge.from === selected.id ? edge.to : edge.from);
                if (!other) return null;
                return <li key={edge.id}>
                  <button type="button" className="btn btn-soft" onClick={() => select(other.id, true)}>{other.title}</button>
                  <small>{labels[edge.kind]}{edge.kind === 'prerequisite' ? edge.from === selected.id ? ' vers la cible' : ' de cette notion' : ''}{!edge.verified ? ' · à vérifier' : ''} · {edge.reason}</small>
                </li>;
              })}</ul>
              {relationRows.length > 35 && <p>Les 35 premières relations sont affichées. L’export contient la vue complète.</p>}
            </details>
          </> : <p>Sélectionne un point dans le graphe ou une connaissance dans la liste.</p>}
          {!loading && !error && <UniverseBuilder graph={graph} node={selected} select={id => {setSubject('');setDepth(0);select(id, true);}} />}
        </section>
      </div>
    </div>
  </div>;
}
