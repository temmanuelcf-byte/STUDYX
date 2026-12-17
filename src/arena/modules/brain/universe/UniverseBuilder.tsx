import { useState, type FormEvent } from 'react';
import { createKnowledge, createKnowledgeRelation } from './repository';
import { universeCourses } from './catalog';
import type { Graph, Node } from './engine';

export default function UniverseBuilder({ graph, node, select }: { graph: Graph; node: Node | undefined; select: (id: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [kind, setKind] = useState<'related' | 'prerequisite'>('related');
  const [targetQuery, setTargetQuery] = useState('');
  const [target, setTarget] = useState('');
  const candidates = graph.nodes.filter(item => item.kind !== 'subject' && item.id !== node?.id && item.chapterIds.length > 0);
  const matching = targetQuery.trim() ? candidates.filter(item =>
    item.title.toLocaleLowerCase('fr').includes(targetQuery.toLocaleLowerCase('fr').trim())) : candidates;
  const field = (data: FormData, key: string) => String(data.get(key) ?? '');

  async function submit(event: FormEvent<HTMLFormElement>, relation: boolean) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setMessage(null);
    try {
      if (relation && node) {
        await createKnowledgeRelation({from: node.id, to: target, kind, reason: field(values, 'reason')});
        setTarget('');
        setTargetQuery('');
      } else {
        const id = await createKnowledge({title: field(values, 'title'), description: field(values, 'description'), chapterId: field(values, 'chapter')});
        select(id);
      }
      form.reset();
      setMessage({text: relation ? 'Relation enregistrée.' : 'Connaissance enregistrée.', error: false});
    } catch (error) {
      setMessage({text: error instanceof Error ? error.message : 'La sauvegarde a échoué.', error: true});
    } finally { setBusy(false); }
  }

  return <section className="brain-builder" aria-label="Édition des connaissances">
    <details>
      <summary>Ajouter une connaissance</summary>
      <form className="brain-form" onSubmit={event => void submit(event, false)}>
        <label>Titre de la connaissance<input name="title" required minLength={2} maxLength={120} /></label>
        <label>Définition<textarea name="description" rows={3} minLength={2} maxLength={1500} required /></label>
        <label>Chapitre de rattachement<select aria-label="Chapitre de rattachement" name="chapter" required defaultValue={node?.chapterIds[0] ?? ''}>
          <option value="" disabled>Choisir un chapitre</option>
          {universeCourses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}
        </select></label>
        <button className="btn btn-primary" type="submit" disabled={busy}>Enregistrer la connaissance</button>
      </form>
    </details>
    {node && node.kind !== 'subject' && node.chapterIds[0] && <details>
      <summary>Ajouter une relation</summary>
      <form className="brain-form" onSubmit={event => void submit(event, true)}>
        <p>Source : <strong>{node.title}</strong></p>
        <label>Type de relation<select aria-label="Type de relation" value={kind} onChange={event => setKind(event.target.value === 'prerequisite' ? 'prerequisite' : 'related')}>
          <option value="related">Est lié à</option>
          <option value="prerequisite">Est un prérequis de</option>
        </select></label>
        <label>Filtrer les cibles<input value={targetQuery} onChange={event => { setTargetQuery(event.target.value); setTarget(''); }} /></label>
        <label>Connaissance cible<select aria-label="Connaissance cible" required value={target} onChange={event => setTarget(event.target.value)}>
          <option value="" disabled>Choisir une cible</option>
          {matching.map(item => <option key={item.id} value={item.id}>{item.title} · {item.chapterIds[0] ?? item.subjectId}</option>)}
        </select></label>
        <label>Justification<textarea name="reason" rows={2} required minLength={2} maxLength={450} /></label>
        <button className="btn btn-primary" type="submit" disabled={busy}>Enregistrer la relation</button>
      </form>
    </details>}
    {message && <p role={message.error ? 'alert' : 'status'}>{message.text}</p>}
  </section>;
}
