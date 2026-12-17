import { Link, useSearchParams } from 'react-router-dom';
import Laboratory, { labs } from './Lab';
import './math-labs.css';

export default function MathLaboratories() {
  const [params, setParams] = useSearchParams();
  const active = labs.find(lab => lab.id === params.get('lab')) ?? labs[0];

  return <div className="math-labs">
    <header className="feature-header">
      <div>
        <h1>Laboratoires de mathématiques</h1>
        <p>Manipule les paramètres et compare les résultats, puis essaie le défi proposé.</p>
      </div>
      <Link to="/laboratoires" className="secondary">Laboratoires de sciences</Link>
    </header>
    <label htmlFor="math-lab-picker">Expérience</label>
    <select id="math-lab-picker" className="form-control" value={active.id}
      onChange={event => setParams({ lab: event.target.value })}>
      {labs.map(lab => <option key={lab.id} value={lab.id}>{lab.title}</option>)}
    </select>
    <Laboratory key={active.id} resourceId={active.id} />
    <nav className="toolbar" aria-label="Ressources du chapitre">
      <Link className="secondary" to={`/lecon/${active.lessonId}`}>Revoir le cours</Link>
      <Link className="primary" to={`/entrainement?lesson=${active.lessonId}`}>Faire les exercices</Link>
    </nav>
  </div>;
}
