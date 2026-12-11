import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, ChevronDown, Compass, RotateCcw } from 'lucide-react';
import { store } from '../legacy/core/store.js';
import './getting-started.css';

const steps = [
  { id: 'course', title: 'Découvrir un cours', detail: 'Choisis un chapitre et avance à ton rythme.', path: '/cours', action: 'Voir les cours' },
  { id: 'diagnostic', title: 'Faire un diagnostic', detail: 'Repère les notions à revoir dans une matière.', path: '/diagnostic', action: 'Commencer' },
  { id: 'practice', title: 'Essayer un exercice', detail: 'Entraîne-toi avec une correction immédiate.', path: '/entrainement', action: 'S’entraîner' },
  { id: 'backup', title: 'Créer une sauvegarde', detail: 'Garde une copie de tes données sur ton appareil.', path: '/sauvegardes', action: 'Sauvegarder' },
];

export default function GettingStarted() {
  const [hidden, setHidden] = useState(false);
  const [version, setVersion] = useState(0);
  const done: string[] = store.state.prefs.startChecklist || [];

  function toggle(id: string) {
    const current: string[] = store.state.prefs.startChecklist || [];
    store.state.prefs.startChecklist = current.includes(id)
      ? current.filter(item => item !== id)
      : [...current, id];
    store.save();
    store.emit('change');
    setVersion(value => value + 1);
  }

  if (hidden) return <button className="getting-started-reopen" onClick={() => setHidden(false)}><Compass size={16} />Afficher le guide de démarrage</button>;

  const completed = steps.filter(step => done.includes(step.id)).length;
  return <section className="getting-started panel" aria-labelledby="getting-started-title">
    <div className="getting-started-heading">
      <div><span className="eyebrow">POUR BIEN COMMENCER</span><h2 id="getting-started-title">Ton guide de démarrage</h2><p>Choisis une première action. Tu peux revenir à cette liste quand tu veux.</p></div>
      <div className="getting-started-progress" aria-label={`${completed} étapes sur ${steps.length} terminées`}><b>{completed}/{steps.length}</b><span>étapes</span></div>
    </div>
    <ol className="getting-started-list">
      {steps.map(step => {
        const checked = done.includes(step.id);
        return <li key={step.id} className={checked ? 'done' : ''}>
          <button className="getting-started-check" type="button" aria-pressed={checked} aria-label={`${checked ? 'Décocher' : 'Cocher'} : ${step.title}`} onClick={() => toggle(step.id)}>{checked && <Check size={15} />}</button>
          <div className="getting-started-copy"><b>{step.title}</b><small>{step.detail}</small></div>
          <Link to={step.path}>{step.action}<ArrowUpRight size={14} /></Link>
        </li>;
      })}
    </ol>
    <button className="getting-started-hide" onClick={() => setHidden(true)}><ChevronDown size={14} />Masquer pour le moment</button>
    {completed === steps.length && <button className="getting-started-reset" onClick={() => { store.state.prefs.startChecklist = []; store.save(); store.emit('change'); setVersion(value => value + 1); }}><RotateCcw size={13} />Recommencer la checklist</button>}
  </section>;
}
