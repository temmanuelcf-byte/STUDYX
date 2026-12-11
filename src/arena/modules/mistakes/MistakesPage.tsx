import {
  AlertTriangle, BookOpenCheck, Check, ClipboardList, Layers, Plus, RefreshCw, Search, Sparkles, Trash2, X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from '../../shared/hooks/useLiveQuery';
import { getDB } from '../../core/database/db';
import type { Chapter, Concept, Mistake, MistakeCategory, Subject } from '../../core/types';
import { classifyMistake } from '../../intelligence';
import {
  createManualMistake, dueMistakes, recurringMistakes, reviewMistake, similarExercises, statusFor,
} from '../../core/services/mistakeService';
import { createCardFromMistake } from '../../core/services/flashcardService';
import { Badge } from '../../shared/components/Badge';
import {
  Button, Card, EmptyState, Field, Input, Modal, PageHeader, SectionHeader, Select, Stat, Tabs, Textarea,
  useConfirm,
} from '../../shared/components/ui';
import { notify } from '../../core/store';
import { relativeDay } from '../../core/ids';

type Tab = 'carnet' | 'revision' | 'recurrentes';

const CATEGORY_LABELS: Record<MistakeCategory, string> = {
  calcul: 'Calcul',
  comprehension: 'Compréhension',
  methode: 'Méthode',
  memorisation: 'Mémorisation',
  inattention: 'Inattention',
};

const STATUS_LABELS: Record<Mistake['status'], { label: string; tone: 'danger' | 'warn' | 'ok' }> = {
  'a-revoir': { label: 'À revoir', tone: 'danger' },
  'en-progression': { label: 'En progression', tone: 'warn' },
  maitrise: { label: 'Maîtrisé', tone: 'ok' },
};

export function MistakesPage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'carnet';
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | MistakeCategory>('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | Mistake['status']>('all');
  const [selected, setSelected] = useState<Mistake | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [similars, setSimilars] = useState<Awaited<ReturnType<typeof similarExercises>>>([]);
  const [reviewQueue, setReviewQueue] = useState<Mistake[]>([]);
  const [recurring, setRecurring] = useState<Awaited<ReturnType<typeof recurringMistakes>>>([]);
  const [noteDraft, setNoteDraft] = useState('');
  const { confirm } = useConfirm();

  const { data: subjects } = useLiveQuery<Subject[]>(() => getDB().subjects.orderBy('order').toArray());
  const { data: chapters } = useLiveQuery<Chapter[]>(() => getDB().chapters.toArray());
  const { data: concepts } = useLiveQuery<Concept[]>(() => getDB().concepts.toArray());
  const { data: mistakes } = useLiveQuery<Mistake[]>(() => getDB().mistakes.orderBy('createdAt').reverse().toArray());

  useEffect(() => {
    void dueMistakes(20).then(setReviewQueue);
    void recurringMistakes().then(setRecurring);
  }, [mistakes]);

  useEffect(() => {
    if (params.get('id')) {
      const found = mistakes.find((m) => m.id === params.get('id'));
      if (found) setSelected(found);
    }
  }, [params, mistakes]);

  useEffect(() => {
    if (selected) void similarExercises(selected).then(setSimilars);
  }, [selected]);

  const subjectById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const chapterById = useMemo(() => new Map(chapters.map((c) => [c.id, c])), [chapters]);
  const conceptById = useMemo(() => new Map(concepts.map((c) => [c.id, c])), [concepts]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return mistakes.filter((m) => {
      if (category !== 'all' && m.category !== category) return false;
      if (subjectFilter !== 'all' && m.subjectId !== subjectFilter) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (q && !`${m.title} ${m.prompt} ${m.correctAnswer}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [mistakes, search, category, subjectFilter, statusFilter]);

  const openMistakes = mistakes.filter((m) => m.status !== 'maitrise');
  const mastered = mistakes.filter((m) => m.status === 'maitrise');

  function setTab(next: Tab) {
    const p = new URLSearchParams(params);
    p.set('tab', next);
    setParams(p, { replace: true });
  }

  async function handleReview(mistake: Mistake, outcome: 'reussi' | 'echoue') {
    const updated = await reviewMistake(mistake.id, outcome, noteDraft || undefined);
    setNoteDraft('');
    if (!updated) return;
    notify(outcome === 'reussi' ? 'Réussie' : 'Encore à revoir', {
      description:
        outcome === 'reussi'
          ? `${updated.consecutiveSuccess}/3 réussites consécutives avant de considérer l’erreur maîtrisée.`
          : 'La prochaine révision est planifiée demain.',
      tone: outcome === 'reussi' ? 'success' : 'info',
    });
    setReviewIndex((i) => Math.min(i + 1, reviewQueue.length - 1));
  }

  async function toFlashcard(mistake: Mistake) {
    await createCardFromMistake(mistake);
    notify('Flashcard créée', { description: 'Disponible dans Languages → Révision.', tone: 'success' });
  }

  async function remove(mistake: Mistake) {
    const ok = await confirm({
      title: 'Supprimer cette erreur ?',
      description: 'L’historique de cette erreur sera définitivement supprimé de cet appareil.',
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    await getDB().mistakes.delete(mistake.id);
    setSelected(null);
    notify('Erreur supprimée', { tone: 'success' });
  }

  const currentReview = reviewQueue[reviewIndex] ?? null;

  return (
    <div>
      <PageHeader
        eyebrow="Module 03"
        title="STUDYX Mistakes"
        description="Chaque erreur des exercices compatibles est enregistrée automatiquement. Une erreur n’est déclarée maîtrisée qu’après trois réussites consécutives."
        actions={<Button variant="primary" icon={<Plus size={15} />} onClick={() => setCreateOpen(true)}>Ajouter une erreur</Button>}
      />

      <div className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Erreurs ouvertes" value={openMistakes.length} tone={openMistakes.length ? 'warn' : 'ok'} hint="À revoir ou en progression" />
        <Stat label="Maîtrisées" value={mastered.length} tone="ok" hint="3 réussites consécutives" />
        <Stat label="Dues aujourd’hui" value={reviewQueue.length} tone={reviewQueue.length ? 'danger' : 'default'} hint="Répétition espacée" />
        <Stat label="Erreurs récurrentes" value={recurring.length} hint="Catégories avec ≥ 2 erreurs" />
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'carnet', label: 'Carnet', icon: <ClipboardList size={13} />, badge: mistakes.length },
            { id: 'revision', label: 'Révision du jour', icon: <RefreshCw size={13} />, badge: reviewQueue.length },
            { id: 'recurrentes', label: 'Récurrentes', icon: <AlertTriangle size={13} />, badge: recurring.length },
          ]}
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <input className="input w-[180px] pl-7" placeholder="Rechercher…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Rechercher une erreur" />
          </div>
          <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="w-auto" aria-label="Matière">
            <option value="all">Toutes matières</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.short}</option>)}
          </Select>
          <Select value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className="w-auto" aria-label="Catégorie">
            <option value="all">Toutes catégories</option>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="w-auto" aria-label="Statut">
            <option value="all">Tous statuts</option>
            <option value="a-revoir">À revoir</option>
            <option value="en-progression">En progression</option>
            <option value="maitrise">Maîtrisé</option>
          </Select>
        </div>
      </div>

      {tab === 'carnet' && (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((mistake) => (
            <Card key={mistake.id} padding="md" hover className="flex flex-col">
              <div className="mb-1 flex items-start gap-1.5">
                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] font-medium uppercase tracking-wide text-ink-3">
                    {subjectById.get(mistake.subjectId)?.short} · {mistake.chapterId ? chapterById.get(mistake.chapterId)?.name : 'hors chapitre'}
                  </p>
                  <h3 className="mt-0.5 line-clamp-2 text-[13px] font-semibold leading-snug">{mistake.title}</h3>
                </div>
                <Badge tone={STATUS_LABELS[mistake.status].tone}>{STATUS_LABELS[mistake.status].label}</Badge>
              </div>
              <p className="line-clamp-2 text-[11.5px] leading-snug text-ink-3">{mistake.prompt}</p>
              <div className="mt-2 space-y-1 text-[11.5px]">
                <p className="text-ink-3">Votre réponse : <span className="text-danger">{mistake.givenAnswer}</span></p>
                <p className="text-ink-3">Attendu : <span className="text-ok">{mistake.correctAnswer}</span></p>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <Badge tone="violet">{CATEGORY_LABELS[mistake.category]}</Badge>
                {mistake.conceptId && <Badge tone="primary">{conceptById.get(mistake.conceptId)?.title}</Badge>}
                {mistake.origin === 'manuel' && <Badge>manuel</Badge>}
              </div>
              <div className="mt-auto flex items-center gap-1 pt-2.5">
                <Button size="sm" variant="outline" onClick={() => setSelected(mistake)}>Ouvrir</Button>
                <Button size="sm" variant="ghost" icon={<Layers size={12} />} onClick={() => toFlashcard(mistake)} aria-label="Créer une flashcard" />
                <span className="ml-auto text-[10.5px] text-ink-3">{relativeDay(mistake.nextReviewAt)}</span>
              </div>
            </Card>
          ))}
          {!filtered.length && (
            <div className="sm:col-span-2 lg:col-span-3">
              <EmptyState
                icon={<BookOpenCheck size={18} />}
                title="Aucune erreur dans cette sélection"
                description="Les erreurs apparaissent automatiquement dès qu’un exercice compatible est échoué, ou manuellement via « Ajouter une erreur »."
                action={<Button size="sm" variant="primary" onClick={() => setCreateOpen(true)}>Ajouter manuellement</Button>}
              />
            </div>
          )}
        </div>
      )}

      {tab === 'revision' && (
        <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr]">
          <div>
            {currentReview ? (
              <Card padding="md">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10.5px] font-medium uppercase tracking-wide text-ink-3">
                      Révision {reviewIndex + 1}/{reviewQueue.length} · {subjectById.get(currentReview.subjectId)?.short}
                    </p>
                    <h3 className="text-[14px] font-semibold">{currentReview.title}</h3>
                  </div>
                  <Badge tone={STATUS_LABELS[currentReview.status].tone}>{STATUS_LABELS[currentReview.status].label}</Badge>
                </div>
                <div className="rounded-[11px] bg-surface-2 px-3 py-2.5 text-[12.5px] leading-relaxed">
                  {currentReview.prompt}
                </div>
                <details className="mt-2 rounded-[10px] border border-line px-3 py-2">
                  <summary className="cursor-pointer text-[12px] font-medium text-ink-2">Voir la correction et la méthode</summary>
                  <p className="mt-1 text-[12px] text-ok">Réponse attendue : {currentReview.correctAnswer}</p>
                  <p className="mt-1 whitespace-pre-line text-[12px] leading-relaxed text-ink-2">{currentReview.explanation}</p>
                  {currentReview.method && <p className="mt-1 text-[12px] leading-relaxed text-ink-2"><strong>Méthode :</strong> {currentReview.method}</p>}
                </details>
                <Field label="Note de révision (facultatif)" className="mt-2">
                  <Input value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder="Ce que j’ai compris cette fois…" />
                </Field>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Button variant="primary" icon={<Check size={14} />} onClick={() => handleReview(currentReview, 'reussi')}>Réussi</Button>
                  <Button variant="danger" icon={<X size={14} />} onClick={() => handleReview(currentReview, 'echoue')}>Encore échoué</Button>
                  <span className="ml-auto text-[11px] text-ink-3">
                    {currentReview.consecutiveSuccess}/3 réussites consécutives
                  </span>
                </div>
                {currentReview.reviews.length > 0 && (
                  <div className="mt-2.5">
                    <p className="section-title mb-1">Historique des corrections</p>
                    <ul className="space-y-0.5">
                      {currentReview.reviews.slice().reverse().map((r, i) => (
                        <li key={i} className="flex items-center gap-2 text-[11px]">
                          <span className={r.outcome === 'reussi' ? 'text-ok' : 'text-danger'}>{r.outcome === 'reussi' ? '✓' : '✗'}</span>
                          <span className="text-ink-3">{new Date(r.at).toLocaleDateString('fr-FR')}</span>
                          {r.note && <span className="truncate text-ink-2">{r.note}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Card>
            ) : (
              <Card padding="lg">
                <EmptyState
                  icon={<BookOpenCheck size={18} />}
                  title="Aucune erreur à réviser maintenant"
                  description="Les erreurs réapparaissent selon un intervalle croissant (1, 2, 4, 7, 14, 30 jours) après chaque réussite."
                  action={<Button size="sm" variant="outline" onClick={() => setTab('carnet')}>Parcourir le carnet</Button>}
                />
              </Card>
            )}
          </div>
          <div className="space-y-3">
            <Card padding="md">
              <SectionHeader title="File de révision" description="Erreurs dues, dans l’ordre d’échéance." />
              {reviewQueue.length ? (
                <ul className="space-y-1">
                  {reviewQueue.map((m, i) => (
                    <li key={m.id}>
                      <button
                        onClick={() => setReviewIndex(i)}
                        className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] ${i === reviewIndex ? 'bg-primary-soft text-primary-ink' : 'hover:bg-surface-2'}`}
                      >
                        <span className="min-w-0 flex-1 truncate">{m.title}</span>
                        <Badge tone={STATUS_LABELS[m.status].tone}>{STATUS_LABELS[m.status].label}</Badge>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12px] text-ink-3">File vide : tout est à jour.</p>
              )}
            </Card>
            <Card padding="md">
              <SectionHeader title="Comment fonctionne la maîtrise d’une erreur" />
              <ul className="space-y-1 text-[11.5px] leading-relaxed text-ink-2">
                <li>• Statut « à revoir » dès l’enregistrement.</li>
                <li>• « en progression » après une première réussite.</li>
                <li>• « maîtrisé » après 3 réussites consécutives.</li>
                <li>• Un échec remet le compteur à zéro et replanifie le lendemain.</li>
              </ul>
            </Card>
          </div>
        </div>
      )}

      {tab === 'recurrentes' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {recurring.map((group) => (
            <Card key={group.category} padding="md">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-warn-soft text-warn"><AlertTriangle size={14} /></span>
                <div>
                  <p className="text-[13px] font-semibold">{group.title}</p>
                  <p className="text-[11px] text-ink-3">{group.count} erreur(s) ouverte(s)</p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {group.conceptIds.map((id) => (
                  <Badge key={id} tone="primary">{conceptById.get(id)?.title ?? id}</Badge>
                ))}
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-ink-3">
                {group.category === 'calcul'
                  ? 'Recommandation : décomposer chaque calcul et vérifier les signes avant de conclure.'
                  : group.category === 'comprehension'
                    ? 'Recommandation : reformuler la consigne avec ses propres mots avant de répondre.'
                    : group.category === 'methode'
                      ? 'Recommandation : écrire la méthode en trois étapes, puis l’appliquer sur un exercice simple.'
                      : group.category === 'memorisation'
                        ? 'Recommandation : créer des flashcards et les réviser trois jours de suite.'
                        : 'Recommandation : relire la réponse avant validation, vérifier unités et signes.'}
              </p>
            </Card>
          ))}
          {!recurring.length && (
            <div className="sm:col-span-2">
              <EmptyState title="Aucune récurrence détectée" description="Une catégorie devient « récurrente » à partir de deux erreurs ouvertes du même type." />
            </div>
          )}
        </div>
      )}

      {/* Détail */}
      <Modal
        open={!!selected}
        onClose={() => { setSelected(null); setParams({ tab: 'carnet' }, { replace: true }); }}
        title={selected?.title ?? ''}
        description={selected ? `${subjectById.get(selected.subjectId)?.name} · ${CATEGORY_LABELS[selected.category]}` : ''}
        size="lg"
      >
        {selected && (
          <div className="space-y-3">
            <div className="rounded-[10px] bg-surface-2 px-3 py-2 text-[12.5px] leading-relaxed">{selected.prompt}</div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-[10px] border border-danger/25 bg-danger-soft px-2.5 py-2">
                <p className="text-[10.5px] font-medium text-danger">Réponse initiale</p>
                <p className="text-[12.5px]">{selected.givenAnswer}</p>
              </div>
              <div className="rounded-[10px] border border-ok/25 bg-ok-soft px-2.5 py-2">
                <p className="text-[10.5px] font-medium text-ok">Correction</p>
                <p className="text-[12.5px]">{selected.correctAnswer}</p>
              </div>
            </div>
            {selected.explanation && (
              <div>
                <p className="section-title mb-1">Explication</p>
                <p className="whitespace-pre-line text-[12.5px] leading-relaxed text-ink-2">{selected.explanation}</p>
              </div>
            )}
            {selected.method && (
              <div>
                <p className="section-title mb-1">Méthode</p>
                <p className="text-[12.5px] leading-relaxed text-ink-2">{selected.method}</p>
              </div>
            )}
            <div>
              <p className="section-title mb-1">Exercices similaires</p>
              {similars.length ? (
                <ul className="space-y-1.5">
                  {similars.map((item, i) => (
                    <li key={i} className="rounded-[10px] border border-line px-2.5 py-2">
                      {item.kind === 'existant' ? (
                        <>
                          <p className="text-[12px] font-medium">{item.exercise.title}</p>
                          <p className="text-[11.5px] text-ink-3">{item.exercise.prompt}</p>
                          <details className="mt-1">
                            <summary className="cursor-pointer text-[11px] font-medium text-primary-ink">Correction</summary>
                            <p className="mt-0.5 text-[11.5px] text-ok">{item.exercise.answer}</p>
                            <ol className="mt-0.5 list-decimal pl-4 text-[11.5px] text-ink-2">
                              {item.exercise.solution.map((s, k) => <li key={k}>{s}</li>)}
                            </ol>
                          </details>
                        </>
                      ) : (
                        <>
                          <p className="text-[12px] font-medium">Exercice généré ({item.generator})</p>
                          <p className="text-[11.5px] text-ink-3">{item.prompt}</p>
                          <details className="mt-1">
                            <summary className="cursor-pointer text-[11px] font-medium text-primary-ink">Correction</summary>
                            <p className="mt-0.5 text-[11.5px] text-ok">{item.answer}</p>
                            <ol className="mt-0.5 list-decimal pl-4 text-[11.5px] text-ink-2">
                              {item.solution.map((s, k) => <li key={k}>{s}</li>)}
                            </ol>
                          </details>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11.5px] text-ink-3">Aucun exercice similaire disponible pour cette matière.</p>
              )}
            </div>
            <div>
              <p className="section-title mb-1">Classement (modifiable)</p>
              <div className="flex flex-wrap gap-1">
                {(Object.keys(CATEGORY_LABELS) as MistakeCategory[]).map((cat) => (
                  <button
                    key={cat}
                    className={`chip ${selected.category === cat ? 'chip-primary' : ''}`}
                    onClick={async () => {
                      await getDB().mistakes.put({ ...selected, category: cat, updatedAt: Date.now() });
                      setSelected({ ...selected, category: cat });
                      notify('Catégorie mise à jour', { tone: 'success' });
                    }}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[10.5px] text-ink-3">
                Classement initial proposé par une heuristique locale — jamais imposé.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 border-t border-line pt-2.5">
              <Button size="sm" variant="primary" icon={<Layers size={13} />} onClick={() => { void toFlashcard(selected); }}>Créer une flashcard</Button>
              <Button size="sm" variant="outline" icon={<RefreshCw size={13} />} onClick={async () => { await getDB().mistakes.put({ ...selected, nextReviewAt: Date.now(), status: 'a-revoir', updatedAt: Date.now() }); notify('Replacée dans la file du jour', { tone: 'success' }); }}>Replanifier</Button>
              <Button size="sm" variant="ghost" icon={<Trash2 size={13} />} onClick={() => remove(selected)} className="ml-auto">Supprimer</Button>
            </div>
          </div>
        )}
      </Modal>

      <CreateMistakeModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        subjects={subjects}
        chapters={chapters}
        concepts={concepts}
      />
    </div>
  );
}

function CreateMistakeModal({
  open, onClose, subjects, chapters, concepts,
}: {
  open: boolean;
  onClose: () => void;
  subjects: Subject[];
  chapters: Chapter[];
  concepts: Concept[];
}) {
  const [form, setForm] = useState({
    subjectId: '', chapterId: '', conceptId: '', title: '', prompt: '', givenAnswer: '', correctAnswer: '',
    explanation: '', method: '', category: 'comprehension' as MistakeCategory,
  });
  const [suggestion, setSuggestion] = useState<{ category: MistakeCategory; confidence: number } | null>(null);

  async function submit() {
    if (!form.subjectId || !form.title.trim() || !form.prompt.trim() || !form.correctAnswer.trim()) {
      notify('Champs requis', { description: 'Matière, titre, énoncé et correction sont nécessaires.', tone: 'error' });
      return;
    }
    await createManualMistake({
      subjectId: form.subjectId,
      chapterId: form.chapterId || null,
      conceptId: form.conceptId || null,
      title: form.title.trim(),
      prompt: form.prompt.trim(),
      givenAnswer: form.givenAnswer.trim(),
      correctAnswer: form.correctAnswer.trim(),
      explanation: form.explanation.trim(),
      method: form.method.trim(),
      category: form.category,
    });
    notify('Erreur ajoutée au carnet', { tone: 'success' });
    setForm({ subjectId: '', chapterId: '', conceptId: '', title: '', prompt: '', givenAnswer: '', correctAnswer: '', explanation: '', method: '', category: 'comprehension' });
    setSuggestion(null);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ajouter une erreur manuellement"
      description="Utile pour les contrôles sur papier. L’exercice original peut être une dictée, un calcul ou un raisonnement."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={submit}>Ajouter au carnet</Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Matière *">
            <Select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value, chapterId: '', conceptId: '' })}>
              <option value="">Choisir…</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </Field>
          <Field label="Chapitre">
            <Select value={form.chapterId} onChange={(e) => setForm({ ...form, chapterId: e.target.value })}>
              <option value="">—</option>
              {chapters.filter((c) => c.subjectId === form.subjectId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Notion (Brain)">
            <Select value={form.conceptId} onChange={(e) => setForm({ ...form, conceptId: e.target.value })}>
              <option value="">—</option>
              {concepts.filter((c) => c.subjectId === form.subjectId).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Titre *">
          <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex. Confusion entre α et β" />
        </Field>
        <Field label="Énoncé *">
          <Textarea rows={2} value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Votre réponse">
            <Input value={form.givenAnswer} onChange={(e) => setForm({ ...form, givenAnswer: e.target.value })} />
          </Field>
          <Field label="Correction *">
            <Input value={form.correctAnswer} onChange={(e) => setForm({ ...form, correctAnswer: e.target.value })} />
          </Field>
        </div>
        <Field label="Catégorie" hint={suggestion ? `Suggestion locale : ${CATEGORY_LABELS[suggestion.category]} (confiance ${Math.round(suggestion.confidence * 100)} %)` : 'La classification est modifiable à tout moment.'}>
          <div className="flex flex-wrap items-center gap-1.5">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as MistakeCategory })}>
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
            <Button
              size="sm"
              variant="ghost"
              icon={<Sparkles size={13} />}
              onClick={() => {
                const res = classifyMistake({ prompt: form.prompt, givenAnswer: form.givenAnswer, correctAnswer: form.correctAnswer, explanation: form.explanation });
                setSuggestion({ category: res.category, confidence: res.confidence });
                setForm({ ...form, category: res.category });
              }}
              type="button"
            >
              Proposer une catégorie
            </Button>
          </div>
        </Field>
        <Field label="Explication détaillée">
          <Textarea rows={3} value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} placeholder="Pourquoi la réponse était fausse…" />
        </Field>
        <Field label="Méthode">
          <Textarea rows={2} value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} placeholder="La démarche à appliquer la prochaine fois…" />
        </Field>
        <p className="text-[11px] text-ink-3">Cette erreur démarrera au statut « à revoir » et reviendra demain dans la file de révision.</p>
      </div>
    </Modal>
  );
}
