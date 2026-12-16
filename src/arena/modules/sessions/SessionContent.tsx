import { AlertTriangle, BookOpen, FlaskConical, Info, ListChecks, Sparkles, Target } from 'lucide-react';
import { Tex } from '../../shared/components/Math';
import type { StudyxSession } from '../../../sessions/types';
import { SessionDiagram } from './SessionDiagrams';
import { VectorLab } from './VectorLab';
import { MethodLab } from './MethodLab';


/** Certaines formules déclaratives portent un intitulé lisible plutôt que du LaTeX. */
function looksLikeLatex(value: string) {
  return /[\\^_{}]|(?:^|\s)[a-zA-Z]\s*=|[≤≥√∑∆π]/.test(value);
}

export function SessionContent({
  session,
  sections,
  onLabProgress,
}: {
  session: StudyxSession;
  sections: string[];
  onLabProgress?: (done: number, total: number) => void;
}) {
  const show = (section: string) => sections.includes(section);

  return (
    <div className="space-y-4">
      {show('objectifs') && (
        <section>
          <div className="mb-2 flex items-center gap-1.5">
            <Target size={14} style={{ color: 'var(--sx-violet-500, #792EF0)' }} />
            <h2 className="text-[13px] font-bold" style={{ color: 'var(--sx-ink, #15121D)' }}>Objectifs d’apprentissage</h2>
          </div>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {session.objectives.map((objective) => (
              <li
                key={objective.id}
                className="flex items-start gap-2 rounded-[10px] border px-2.5 py-2 text-[12px] leading-snug"
                style={{ borderColor: 'var(--sx-line)', background: 'var(--sx-soft)' }}
              >
                <span
                  className="mt-0.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ background: 'var(--sx-cyan-600, #08B0D1)' }}
                  aria-hidden="true"
                />
                <span>{objective.text}</span>
                <span className="ml-auto hidden shrink-0 text-[9px] uppercase tracking-wide sx-muted sm:inline">
                  {objective.level}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {show('prerequis') && session.prerequisites.length > 0 && (
        <section>
          <div className="mb-2 flex items-center gap-1.5">
            <ListChecks size={14} style={{ color: 'var(--sx-cyan-600, #08B0D1)' }} />
            <h2 className="text-[13px] font-bold" style={{ color: 'var(--sx-ink, #15121D)' }}>Prérequis</h2>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {session.prerequisites.map((prerequisite) => (
              <div
                key={prerequisite.id}
                className="rounded-[10px] border px-2.5 py-2"
                style={{ borderColor: 'var(--sx-line)', background: 'var(--sx-card)' }}
              >
                <p className="text-[11.5px] font-semibold">{prerequisite.label}</p>
                <p className="mt-0.5 text-[10.5px] leading-snug sx-muted">{prerequisite.refresher}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {show('cours') && (
        <section>
          <div className="mb-2 flex items-center gap-1.5">
            <BookOpen size={14} style={{ color: 'var(--sx-violet-500, #792EF0)' }} />
            <h2 className="text-[13px] font-bold" style={{ color: 'var(--sx-ink, #15121D)' }}>Rappel de cours</h2>
          </div>
          <div className="space-y-2">
            {session.course.map((block) => (
              <article key={block.id} className={`sx-course-block ${block.kind === 'callout' ? 'sx-callout' : ''}`} data-tone={block.tone ?? 'info'}>
                <h3 className="flex items-center gap-1.5">
                  {block.kind === 'callout' && (block.tone === 'warning' ? <AlertTriangle size={12} /> : <Info size={12} />)}
                  {block.title}
                </h3>
                {block.text && <p>{block.text}</p>}
                {block.items && (
                  block.kind === 'steps'
                    ? <ol className="sx-step-list mt-1.5">{block.items.map((item) => <li key={item}>{item}</li>)}</ol>
                    : <ul className="mt-1 list-disc space-y-1 pl-4">{block.items.map((item) => <li key={item}>{item}</li>)}</ul>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {show('definitions') && (
        <section>
          <div className="mb-2 flex items-center gap-1.5">
            <Sparkles size={14} style={{ color: 'var(--sx-cyan-600, #08B0D1)' }} />
            <h2 className="text-[13px] font-bold" style={{ color: 'var(--sx-ink, #15121D)' }}>Définitions</h2>
          </div>
          <dl className="grid gap-1.5 sm:grid-cols-2">
            {session.definitions.map((definition) => (
              <div className="sx-definition" key={definition.id}>
                <dt>{definition.term}</dt>
                <dd>{definition.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {show('formules') && (
        <section>
          <div className="mb-2 flex items-center gap-1.5">
            <span className="text-[13px] font-bold" style={{ color: 'var(--sx-violet-900, #43129A)' }}>fx</span>
            <h2 className="text-[13px] font-bold" style={{ color: 'var(--sx-ink, #15121D)' }}>Formules et repères</h2>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {session.formulas.map((formula) => (
              <div
                key={formula.id}
                className="rounded-[10px] border px-2.5 py-2"
                style={{ borderColor: 'var(--sx-line)', background: 'var(--sx-soft)' }}
              >
                <p className="text-[10.5px] font-semibold uppercase tracking-wide sx-muted">{formula.label}</p>
                {formula.latex && looksLikeLatex(formula.latex) && (
                  <div className="mt-0.5 text-[13px]"><Tex>{formula.latex}</Tex></div>
                )}
                {formula.latex && !looksLikeLatex(formula.latex) && (
                  <p className="mt-0.5 text-[12px] font-semibold leading-snug">{formula.latex}</p>
                )}
                {!formula.latex && (
                  <p className="mt-0.5 font-mono text-[12px] leading-relaxed">{formula.expression}</p>
                )}
                {formula.latex && <p className="mt-0.5 text-[10.5px] sx-muted">{formula.expression}</p>}
                {formula.conditions && <p className="mt-0.5 text-[10.5px] sx-muted">{formula.conditions}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {show('exemples') && (
        <section>
          <div className="mb-2 flex items-center gap-1.5">
            <FlaskConical size={14} style={{ color: 'var(--sx-cyan-600, #08B0D1)' }} />
            <h2 className="text-[13px] font-bold" style={{ color: 'var(--sx-ink, #15121D)' }}>Exemples corrigés</h2>
          </div>
          <div className="space-y-2">
            {session.examples.map((example) => (
              <article key={example.id} className="sx-course-block">
                <h3>{example.title}</h3>
                <p className="font-medium" style={{ color: 'var(--sx-ink, #15121D)' }}>{example.statement}</p>
                <ol className="sx-step-list mt-1.5">
                  {example.steps.map((step, index) => <li key={`${example.id}-step-${index}`}>{step.text}</li>)}
                </ol>
                <p className="mt-1.5 rounded-md px-2 py-1 text-[11.5px] font-semibold" style={{ background: 'rgba(8,176,209,.09)', color: 'var(--sx-violet-900, #43129A)' }}>
                  Réponse : {example.answer}
                </p>
                {example.pitfall && <p className="mt-1 text-[10.5px] leading-snug sx-muted">Attention : {example.pitfall}</p>}
              </article>
            ))}
          </div>
        </section>
      )}

      {show('schemas') && session.diagrams.length > 0 && (
        <section>
          <div className="mb-2 flex items-center gap-1.5">
            <span className="text-[13px] font-bold" style={{ color: 'var(--sx-violet-900, #43129A)' }}>◇</span>
            <h2 className="text-[13px] font-bold" style={{ color: 'var(--sx-ink, #15121D)' }}>Schémas</h2>
          </div>
          <div className="grid gap-2 xl:grid-cols-2">
            {session.diagrams.map((diagram) => <SessionDiagram diagram={diagram} key={diagram.id} />)}
          </div>
        </section>
      )}

      {show('laboratoire') && session.labs.length > 0 && (
        <section>
          <div className="mb-2 flex items-center gap-1.5">
            <Target size={14} style={{ color: 'var(--sx-cyan-600, #08B0D1)' }} />
            <h2 className="text-[13px] font-bold" style={{ color: 'var(--sx-ink, #15121D)' }}>
              {session.labs.length > 1
                ? 'Laboratoires'
                : session.labs[0].kind === 'method-order'
                  ? 'Laboratoire de méthode'
                  : session.labs[0].title}
            </h2>
          </div>
          <div className="space-y-2">
            {session.labs.map((lab) => (
              <div key={lab.id} className="rounded-[13px] border p-3" style={{ borderColor: 'var(--sx-line)', background: 'var(--sx-card)' }}>
                {lab.kind === 'vectors-two-points'
                  ? <VectorLab lab={lab} onProgress={onLabProgress} />
                  : <MethodLab lab={lab} onProgress={onLabProgress} />}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
