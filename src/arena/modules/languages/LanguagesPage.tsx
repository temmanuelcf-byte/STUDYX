import {
  BookOpen, Check, Download, Languages as LangIcon, PencilLine, Plus, RefreshCw, Trash2, Upload, Volume2, X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from '../../shared/hooks/useLiveQuery';
import { getDB } from '../../core/database/db';
import type { Deck, Flashcard, LangCode, LangProgress, VocabItem, VocabularyList } from '../../core/types';
import { createCard, deckStats, dueCards, reviewCard } from '../../core/services/flashcardService';
import { recordAttempt } from '../../core/services/attemptService';
import { normalizeAnswer, uid } from '../../core/ids';
import { Badge } from '../../shared/components/Badge';
import {
  Button, Card, EmptyState, Field, Input, Modal, PageHeader, ProgressBar, SectionHeader, Select, Stat, Tabs, Textarea, useConfirm,
} from '../../shared/components/ui';
import { notify } from '../../core/store';
import { addTimelineEvent } from '../../core/database/timelineService';
import { writeFileDownload, toCsv } from '../../shared/utils/download';

type Tab = 'revision' | 'vocabulaire' | 'exercices' | 'chinois';
type ExerciseKind = 'traduction' | 'dictee' | 'conjugaison' | 'texte-a-trous' | 'association';

const LANGS: Array<{ code: LangCode; label: string; speech: string }> = [
  { code: 'fr', label: 'Français', speech: 'fr-FR' },
  { code: 'en', label: 'Anglais', speech: 'en-GB' },
  { code: 'zh', label: 'Chinois', speech: 'zh-CN' },
  { code: 'es', label: 'Espagnol', speech: 'es-ES' },
];

const CONJUGATION: Array<{ lang: LangCode; prompt: string; answer: string; hint: string }> = [
  { lang: 'en', prompt: 'Conjuguez « to be » au prétérit, 3ᵉ personne du singulier.', answer: 'was', hint: 'I was, you were, he/she/it …' },
  { lang: 'en', prompt: 'Conjuguez « to have » au present perfect, 1ʳᵉ personne du singulier.', answer: 'have had', hint: 'have/has + participe passé' },
  { lang: 'en', prompt: 'Conjuguez « to go » au prétérit, 3ᵉ personne du singulier.', answer: 'went', hint: 'Verbe irrégulier : go – went – gone' },
  { lang: 'fr', prompt: 'Conjuguez « être » au présent, 1ʳᵉ personne du pluriel.', answer: 'nous sommes', hint: 'Radical : sommes' },
  { lang: 'fr', prompt: 'Conjuguez « avoir » au futur simple, 1ʳᵉ personne du singulier.', answer: 'j’aurai', hint: 'Radical aur-' },
  { lang: 'es', prompt: 'Conjuguez « ser » au présent, 2ᵉ personne du singulier.', answer: 'eres', hint: 'yo soy, tú …' },
  { lang: 'es', prompt: 'Conjuguez « tener » au présent, 1ʳᵉ personne du singulier.', answer: 'tengo', hint: 'Verbe irrégulier à la 1ʳᵉ personne' },
  { lang: 'zh', prompt: 'Quel est le ton du « shì » de « être » ?', answer: '4e ton', hint: 'shì descend, comme une affirmation' },
];

const TEXTS_A_TROUS: Array<{ lang: LangCode; text: string; blanks: string[] }> = [
  { lang: 'en', text: 'She ___ (be) late yesterday because the bus did not come.', blanks: ['was'] },
  { lang: 'en', text: 'I ___ (already / finish) my homework.', blanks: ['have already finished', 'have finished'] },
  { lang: 'es', text: 'Yo ___ (tener) dos hermanos y una hermana.', blanks: ['tengo'] },
];

export function LanguagesPage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'revision';
  const [deckFilter, setDeckFilter] = useState('all');
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof deckStats>>>([]);
  const [newCardOpen, setNewCardOpen] = useState(false);
  const [progress, setProgress] = useState<LangProgress[]>([]);
  const [exerciseLang, setExerciseLang] = useState<LangCode>('en');
  const [exerciseKind, setExerciseKind] = useState<ExerciseKind>('traduction');
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const [currentText, setCurrentText] = useState(0);
  const { confirm } = useConfirm();

  const { data: decks } = useLiveQuery<Deck[]>(() => getDB().decks.toArray());
  const { data: cardsLive } = useLiveQuery<Flashcard[]>(() => getDB().flashcards.toArray());
  const { data: lists } = useLiveQuery<VocabularyList[]>(() => getDB().vocabLists.orderBy('name').toArray());
  const { data: langProgress } = useLiveQuery<LangProgress[]>(() => getDB().langProgress.toArray());

  useEffect(() => {
    void refreshQueue();
    void deckStats().then(setStats);
    setProgress(langProgress);
  }, [cardsLive, langProgress, deckFilter]);

  useEffect(() => {
    if (params.get('action') === 'nouvelle-carte') {
      setNewCardOpen(true);
      params.delete('action');
      setParams(params, { replace: true });
    }
  }, [params, setParams]);

  async function refreshQueue() {
    const due = await dueCards(deckFilter === 'all' ? undefined : deckFilter, 50);
    setCards(due);
    setCardIndex(0);
    setRevealed(false);
  }

  function setTab(next: Tab) {
    const p = new URLSearchParams(params);
    p.set('tab', next);
    setParams(p, { replace: true });
  }

  const current = cards[cardIndex] ?? null;
  const deckById = useMemo(() => new Map(decks.map((d) => [d.id, d])), [decks]);

  async function grade(g: 1 | 2 | 3 | 4) {
    if (!current) return;
    await reviewCard(current.id, g);
    await addTimelineEvent({
      module: 'languages',
      kind: 'flashcard',
      title: `Flashcard révisée (note ${g}/4)`,
      detail: current.front.slice(0, 60),
    });
    setRevealed(false);
    setCardIndex((i) => Math.min(i + 1, cards.length));
  }

  function speak(text: string, lang: LangCode) {
    if (!('speechSynthesis' in window)) {
      notify('Synthèse vocale indisponible', { tone: 'error' });
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANGS.find((l) => l.code === lang)?.speech ?? 'fr-FR';
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  async function bumpProgress(lang: LangCode, skill: LangProgress['skill'], correct: boolean) {
    const id = `${lang}:${skill}`;
    const existing = await getDB().langProgress.get(id);
    await getDB().langProgress.put({
      id,
      lang,
      skill,
      attempted: (existing?.attempted ?? 0) + 1,
      correct: (existing?.correct ?? 0) + (correct ? 1 : 0),
      updatedAt: Date.now(),
    });
  }

  const question=useMemo(()=>{
    const items=lists.find(l=>l.lang===exerciseLang)?.items||[];
    const item=items[currentText%Math.max(1,items.length)];
    const conceptId=exerciseLang==='en'?'c_irreguliers':exerciseLang==='zh'?'c_pinyin':exerciseLang==='es'?'language:es':'c_lecture_lineaire';
    if(exerciseKind==='conjugaison'){
      const pool=CONJUGATION.filter(c=>c.lang===exerciseLang),q=pool[currentText%Math.max(1,pool.length)];
      return {prompt:q?.prompt||'Aucun exercice dans cette langue.',expected:q?[q.answer]:[],conceptId};
    }
    if(exerciseKind==='texte-a-trous'){
      const pool=TEXTS_A_TROUS.filter(c=>c.lang===exerciseLang),q=pool[currentText%Math.max(1,pool.length)];
      return {prompt:q?.text||'Aucun texte dans cette langue.',expected:q?q.blanks:[],conceptId};
    }
    return {prompt:!item?'Ajoute une liste de vocabulaire dans cette langue.':exerciseKind==='dictee'?'Écoute le mot, puis écris-le.':exerciseKind==='association'?`Quel mot correspond à « ${item.translation} » ?`:`Traduis « ${item.term} » en français.`,expected:item?[exerciseKind==='traduction'?item.translation:item.term]:[],conceptId,audio:item?.term};
  },[lists,exerciseLang,exerciseKind,currentText]);
  async function validateExercise() {
    if(feedback||!answer.trim()||!question.expected.length)return;
    const expected=question.expected,promptText=question.prompt,conceptId=question.conceptId;
    const isCorrect = expected.some((e) => normalizeAnswer(e) === normalizeAnswer(answer));
    setFeedback({
      correct: isCorrect,
      message: isCorrect ? 'Correct.' : `Attendu : ${expected[0]}.`,
    });
    const fakeExerciseId = `lang_${exerciseKind}_${exerciseLang}`;
    const subject = exerciseLang;
    await recordAttempt({
      exercise: {
        id: fakeExerciseId,
        conceptId,
        subjectId: subject,
        chapterId: subject === 'zh' ? 'ch_zh_1' : subject === 'fr' ? 'ch_fr_1' : subject==='es'?'language-es':'ch_en_1',
        title: `Langues — ${exerciseKind}`,
        prompt: promptText,
        answer: expected[0],
        alternatives: expected.slice(1),
        solution: [`Réponse attendue : ${expected.join(' ou ')}`],
        difficulty: 2,
      },
      given: answer,
      source: 'languages',
      durationMs: 12_000,
      skipMistake: false,
    });
    await bumpProgress(exerciseLang, exerciseKind === 'dictee' ? 'dictee' : exerciseKind === 'conjugaison' ? 'conjugaison' : 'traduction', isCorrect);
    setAnswer('');
  }

  async function importCsv(file: File, lang: LangCode) {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) return;
    const items: VocabItem[] = [];
    for (const line of lines) {
      const [term, translation, pinyin, example] = line.split(/[;,\t]/).map((s) => s?.trim().replace(/^"|"$/g, ''));
      if (!term || !translation) continue;
      if (/^(term|mot|word)$/i.test(term)) continue;
      items.push({ id: uid('v'), term, translation, pinyin, example });
    }
    if (!items.length) {
      notify('Import vide', { description: 'Format attendu : mot;traduction; (pinyin;exemple facultatifs).', tone: 'error' });
      return;
    }
    const existing = lists.find((l) => l.lang === lang);
    if (existing) {
      await getDB().vocabLists.put({ ...existing, items: [...existing.items, ...items], updatedAt: Date.now() });
    } else {
      await getDB().vocabLists.put({
        id: uid('vl'), name: `${LANGS.find((l) => l.code === lang)?.label} — liste importée`, lang, items,
        createdAt: Date.now(), updatedAt: Date.now(),
      });
    }
    notify('Liste importée', { description: `${items.length} entrées ajoutées.`, tone: 'success' });
  }

  const chineseList = lists.find((l) => l.lang === 'zh');

  return (
    <div>
      <PageHeader
        eyebrow="Module 10"
        title="STUDYX Languages"
        description="Flashcards à répétition espacée, traduction, dictée, conjugaison et espace chinois avec tracé des caractères. Les données de tracé sont locales."
        actions={
          <>
            <Button variant="outline" icon={<Upload size={14} />} onClick={() => document.getElementById('csv-input')?.click()}>Importer CSV</Button>
            <Button variant="primary" icon={<Plus size={15} />} onClick={() => setNewCardOpen(true)}>Nouvelle flashcard</Button>
          </>
        }
      />
      <input
        id="csv-input"
        type="file"
        accept=".csv,text/csv,text/plain"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void importCsv(file, exerciseLang);
          e.target.value = '';
        }}
      />

      <div className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Cartes dues" value={cards.length} tone={cards.length ? 'warn' : 'ok'} hint="Toutes langues" />
        <Stat label="Decks" value={decks.length} />
        <Stat label="Listes de vocabulaire" value={lists.length} hint={`${lists.reduce((s, l) => s + l.items.length, 0)} entrées`} />
        <Stat label="Exercices réussis" value={`${progress.reduce((s, p) => s + p.correct, 0)}/${progress.reduce((s, p) => s + p.attempted, 0)}`} tone="primary" />
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'revision', label: 'Révision', icon: <RefreshCw size={13} />, badge: cards.length },
            { id: 'vocabulaire', label: 'Vocabulaire', icon: <BookOpen size={13} /> },
            { id: 'exercices', label: 'Exercices', icon: <LangIcon size={13} /> },
            { id: 'chinois', label: 'Espace chinois', icon: <PencilLine size={13} /> },
          ]}
        />
        <Select value={deckFilter} onChange={(e) => setDeckFilter(e.target.value)} className="w-auto" aria-label="Filtrer par deck">
          <option value="all">Tous les decks</option>
          {decks.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </Select>
      </div>

      {tab === 'revision' && (
        <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr]">
          <div>
            {current ? (
              <Card padding="lg">
                <div className="mb-2 flex items-center justify-between">
                  <Badge tone="primary">{deckById.get(current.deckId)?.name ?? 'Deck'}</Badge>
                  <span className="text-[11px] text-ink-3">carte {cardIndex + 1}/{cards.length}</span>
                </div>
                <div className="rounded-[12px] border border-line bg-surface-2 px-4 py-6 text-center">
                  <p className="text-[19px] font-medium leading-snug">{current.front}</p>
                  {revealed && (
                    <div className="mt-3 border-t border-line pt-3">
                      <p className="text-[16px] text-ink">{current.back}</p>
                      {current.extra && <p className="mt-1 text-[12px] text-ink-3">{current.extra}</p>}
                    </div>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                  {!revealed ? (
                    <Button variant="primary" onClick={() => setRevealed(true)}>Afficher la réponse</Button>
                  ) : (
                    <>
                      <Button variant="danger" onClick={() => grade(1)} title="À revoir (1)">À revoir</Button>
                      <Button variant="outline" onClick={() => grade(2)} title="Difficile (2)">Difficile</Button>
                      <Button variant="outline" onClick={() => grade(3)} title="Bien (3)">Bien</Button>
                      <Button variant="primary" onClick={() => grade(4)} title="Facile (4)">Facile</Button>
                    </>
                  )}
                  <Button variant="ghost" icon={<Volume2 size={14} />} onClick={() => speak(current.front, 'en')} aria-label="Écouter" />
                </div>
                <p className="mt-2 text-center text-[10.5px] text-ink-3">
                  Planification FSRS : rétention visée 90 %. Échéance actuelle : {current.intervalDays > 1 ? `dans ${current.intervalDays} jours` : current.intervalDays === 1 ? 'demain' : 'dans peu (étape d’apprentissage)'}.
                </p>
              </Card>
            ) : (
              <Card padding="lg">
                <EmptyState
                  icon={<Check size={18} />}
                  title="Aucune carte due"
                  description="La file est vide pour ce deck. Les prochaines cartes reviendront selon leur intervalle de répétition."
                  action={<Button size="sm" variant="outline" onClick={() => setTab('vocabulaire')}>Ajouter du vocabulaire</Button>}
                />
              </Card>
            )}
          </div>
          <div className="space-y-3">
            <Card padding="md">
              <SectionHeader title="Decks" description="Cartes dues et maîtrisées par deck." />
              <ul className="space-y-1.5">
                {stats.map((s) => (
                  <li key={s.deck.id} className="rounded-[10px] border border-line px-2.5 py-1.5">
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-[12px] font-medium">{s.deck.name}</span>
                      {s.due > 0 && <Badge tone="warn">{s.due} dues</Badge>}
                      <Badge>{s.total} cartes</Badge>
                    </div>
                    <div className="mt-1"><ProgressBar value={s.mastered} max={Math.max(1, s.total)} height={3} tone="ok" /></div>
                    <p className="mt-0.5 text-[10px] text-ink-3">{s.mastered} maîtrisée(s) (intervalle ≥ 21 j)</p>
                  </li>
                ))}
              </ul>
            </Card>
            <Card padding="md" className="bg-surface-2">
              <p className="section-title mb-1">Répétition espacée</p>
              <p className="text-[11.5px] leading-relaxed text-ink-3">
                « À revoir » réinitialise l’intervalle à 1 jour et abaisse légèrement la facilité. « Facile » allonge
                l’intervalle. Tout est calculé localement ; aucun envoi réseau.
              </p>
            </Card>
          </div>
        </div>
      )}

      {tab === 'vocabulaire' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {lists.map((list) => (
            <Card key={list.id} padding="md">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold">{list.name}</p>
                  <p className="text-[11px] text-ink-3">{list.items.length} entrée(s) · {LANGS.find((l) => l.code === list.lang)?.label}</p>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" icon={<Volume2 size={12} />} onClick={() => list.items[0] && speak(list.items[0].term, list.lang)} aria-label="Écouter le premier mot" />
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Download size={12} />}
                    onClick={() => {
                      writeFileDownload(toCsv(list.items.map((i) => ({ mot: i.term, traduction: i.translation, pinyin: i.pinyin ?? '', exemple: i.example ?? '' }))), `${list.lang}-vocabulaire.csv`, 'text/csv');
                      notify('Liste exportée', { tone: 'success' });
                    }}
                    aria-label="Exporter la liste"
                  />
                </div>
              </div>
              <ul className="max-h-56 space-y-0.5 overflow-y-auto">
                {list.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-[12px] hover:bg-surface-2">
                    <span className="min-w-0 flex-1 truncate font-medium">{item.term}</span>
                    {item.pinyin && <span className="shrink-0 text-[11px] text-ink-3">{item.pinyin}</span>}
                    <span className="min-w-0 flex-1 truncate text-right text-ink-2">{item.translation}</span>
                    <button onClick={() => speak(item.term, list.lang)} className="text-ink-3 hover:text-primary" aria-label="Écouter">
                      <Volume2 size={11} />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
          {!lists.length && <EmptyState title="Aucune liste" description="Importez un CSV ou créez une liste de vocabulaire." />}
        </div>
      )}

      {tab === 'exercices' && (
        <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr]">
          <Card padding="md">
            <SectionHeader title="Exercice" description="Chaque réponse est enregistrée dans Mastery et, en cas d’erreur, dans Mistakes." />
            <div className="mb-2 flex flex-wrap gap-1.5">
              <Select value={exerciseLang} onChange={(e) => { setExerciseLang(e.target.value as LangCode); setFeedback(null);setAnswer(''); }} className="w-auto" aria-label="Langue">
                {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
              </Select>
              <Select value={exerciseKind} onChange={(e) => { setExerciseKind(e.target.value as ExerciseKind); setFeedback(null);setAnswer(''); }} className="w-auto" aria-label="Type d’exercice">
                <option value="traduction">Traduction</option>
                <option value="conjugaison">Conjugaison</option>
                <option value="dictee">Dictée</option>
                <option value="texte-a-trous">Texte à trous</option>
                <option value="association">Association</option>
              </Select>
              {(
                <Button size="sm" variant="ghost" onClick={() => { setCurrentText((c) => c + 1); setFeedback(null);setAnswer(''); }}>Autre question</Button>
              )}
            </div>
            <div className="rounded-[11px] bg-surface-2 px-3 py-3 text-[13px] leading-relaxed">
              {question.prompt}{exerciseKind==='dictee'&&question.audio&&<Button size="sm" onClick={()=>speak(question.audio!,exerciseLang)}>Écouter le mot</Button>}
            </div>
            <div className="mt-2 flex flex-col gap-1.5 sm:flex-row">
              <Input value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Votre réponse…" onKeyDown={(e) => e.key === 'Enter' && validateExercise()} aria-label="Votre réponse" />
              <Button variant="primary" onClick={validateExercise} disabled={!!feedback||!answer.trim()||!question.expected.length}>Valider</Button>
            </div>
            {feedback && (
              <p className={`mt-1.5 text-[12.5px] ${feedback.correct ? 'text-ok' : 'text-danger'}`}>{feedback.message}</p>
            )}
          </Card>
          <div className="space-y-3">
            <Card padding="md">
              <SectionHeader title="Progression par langue" />
              {LANGS.map((lang) => {
                const entries = progress.filter((p) => p.lang === lang.code);
                const attempted = entries.reduce((s, p) => s + p.attempted, 0);
                const correct = entries.reduce((s, p) => s + p.correct, 0);
                return (
                  <div key={lang.code} className="mb-1.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span>{lang.label}</span>
                      <span className="tabular-nums text-ink-3">{attempted ? `${correct}/${attempted}` : 'non évalué'}</span>
                    </div>
                    <ProgressBar value={attempted ? (correct / attempted) * 100 : 0} height={4} tone={attempted && correct / attempted >= 0.7 ? 'ok' : 'primary'} />
                  </div>
                );
              })}
            </Card>
            <Card padding="md" className="bg-surface-2">
              <p className="section-title mb-1">Prononciation</p>
              <p className="text-[11.5px] leading-relaxed text-ink-3">
                La reconnaissance vocale reste facultative. Ses résultats ne constituent jamais une évaluation certaine
                de la prononciation : ils sont présentés comme un simple indice d’entraînement, et seul l’appareil traite l’audio
                lorsque le navigateur le permet hors ligne.
              </p>
            </Card>
          </div>
        </div>
      )}

      {tab === 'chinois' && (
        <ChineseSpace list={chineseList ?? null} onSpeak={speak} onProgress={bumpProgress} />
      )}

      <NewCardModal
        open={newCardOpen}
        onClose={() => setNewCardOpen(false)}
        decks={decks}
        onCreated={() => { void refreshQueue(); void deckStats().then(setStats); }}
      />
    </div>
  );
}

/* ------------------------------- Espace chinois ---------------------------- */

function ChineseSpace({
  list, onSpeak, onProgress,
}: {
  list: VocabularyList | null;
  onSpeak: (text: string, lang: LangCode) => void;
  onProgress: (lang: LangCode, skill: LangProgress['skill'], correct: boolean) => Promise<void>;
}) {
  const [selected, setSelected] = useState(list?.items[0]?.term?.[0] ?? '你');
  const [quizMode, setQuizMode] = useState<'reconnaissance' | 'traduction' | 'pinyin'>('reconnaissance');
  const [quiz, setQuiz] = useState<{ question: string; choices: string[]; answer: string } | null>(null);
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);
  const writerRef = useRef<HTMLDivElement>(null);
  const writerInstance = useRef<{ animateCharacter: () => void; quiz: (opts: Record<string, unknown>) => void } | null>(null);
  const [dataAvailable, setDataAvailable] = useState<boolean | null>(null);

  const chars = useMemo(() => {
    const fromList = (list?.items ?? []).flatMap((i) => i.term.split(''));
    return Array.from(new Set(['你', '好', '谢', '学', '生', '们', '老', '师', '校', '朋', '友', '今', '汉', '语', ...fromList]));
  }, [list]);

  useEffect(() => {
    let cancelled = false;
    if (!writerRef.current) return;
    writerRef.current.innerHTML = '';
    void import('./hanziSetup').then(({ createWriter }) => {
      if (cancelled || !writerRef.current) return;
      try {
        const writer = createWriter(writerRef.current, selected, {});
        writerInstance.current = writer as unknown as { animateCharacter: () => void; quiz: (o: Record<string, unknown>) => void };
        setDataAvailable(true);
      } catch {
        setDataAvailable(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  function newQuiz() {
    const items = list?.items ?? [];
    if (!items.length) return;
    const item = items[Math.floor(Math.random() * items.length)];
    const others = items.filter((i) => i.id !== item.id).slice(0, 3);
    let question = '';
    let answer = '';
    if (quizMode === 'reconnaissance') {
      question = `Quel est le pinyin de « ${item.term} » ?`;
      answer = item.pinyin ?? item.translation;
    } else if (quizMode === 'traduction') {
      question = `Que signifie « ${item.term} » ?`;
      answer = item.translation;
    } else {
      question = `Quel caractère correspond à « ${item.pinyin ?? item.translation} » ?`;
      answer = item.term;
    }
    const choices = [answer, ...others.map((o) => (quizMode === 'pinyin' ? (o.pinyin??o.translation) : quizMode === 'traduction' ? o.translation : o.term))].slice(0, 4);
    setQuiz({ question, choices: choices.sort(() => Math.random() - 0.5), answer });
    setQuizAnswer(null);
  }

  async function answerQuiz(choice: string) {
    if (!quiz||quizAnswer!==null) return;
    setQuizAnswer(choice);
    const correct = choice === quiz.answer;
    await onProgress('zh', 'hanzi', correct);
    await recordAttempt({exercise:{id:'hanzi-quiz',conceptId:'c_pinyin',subjectId:'zh',chapterId:'ch_zh_1',title:'Quiz chinois',prompt:quiz.question,answer:quiz.answer,solution:['Réponse : '+quiz.answer],difficulty:1},given:choice,source:'languages',durationMs:0});
    notify(correct ? 'Bonne réponse' : `Réponse attendue : ${quiz.answer}`, { tone: correct ? 'success' : 'info' });
  }

  return (
    <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
      <Card padding="md">
        <SectionHeader title="Ordre des traits" description="Hanzi Writer — données locales Make Me a Hanzi (licence Arphic PL)." icon={<PencilLine size={15} />} />
        <div className="flex flex-wrap items-start gap-4">
          <div className="rounded-[11px] border border-line bg-surface p-2">
            <div ref={writerRef} className="[&_svg]:!bg-transparent" aria-label={`Tracé du caractère ${selected}`} />
          </div>
          <div className="min-w-[180px] flex-1">
            <p className="text-[26px] font-medium leading-none">{selected}</p>
            <p className="mt-1 text-[12px] text-ink-2">
              {(list?.items ?? []).find((i) => i.term.includes(selected))?.pinyin ?? '—'}
            </p>
            <p className="text-[12px] text-ink-3">
              {(list?.items ?? []).find((i) => i.term.includes(selected))?.translation ?? 'caractère seul'}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Button size="sm" variant="primary" onClick={() => writerInstance.current?.animateCharacter()}>Animer</Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  writerInstance.current?.quiz({
                    onComplete: (summary: { totalMistakes: number }) => {
                      void onProgress('zh', 'hanzi', summary.totalMistakes === 0);
                      notify(summary.totalMistakes === 0 ? 'Tracé exact' : `Tracé terminé — ${summary.totalMistakes} erreur(s)`, {
                        tone: summary.totalMistakes === 0 ? 'success' : 'info',
                      });
                    },
                  })
                }
              >
                Écrire (quiz)
              </Button>
              <Button size="sm" variant="ghost" icon={<Volume2 size={13} />} onClick={() => onSpeak(selected, 'zh')}>Écouter</Button>
            </div>
            {dataAvailable === false && (
              <p className="mt-1.5 text-[10.5px] text-danger">
                Données de tracé indisponibles pour ce caractère hors ligne.
              </p>
            )}
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-ink-3">
              Compatible souris, doigt et Apple Pencil : l’écriture se fait directement dans la zone de tracé.
            </p>
          </div>
        </div>
        <div className="mt-3">
          <p className="section-title mb-1">Caractères disponibles localement ({chars.length})</p>
          <div className="flex flex-wrap gap-1">
            {chars.map((char) => (
              <button
                key={char}
                onClick={() => setSelected(char)}
                className={`h-8 w-8 rounded-[7px] border text-[15px] ${selected === char ? 'border-primary bg-primary-soft' : 'border-line hover:bg-surface-2'}`}
              >
                {char}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <div className="space-y-3">
        <Card padding="md">
          <SectionHeader title="Quiz chinois" description="Reconnaissance, traduction et pinyin." />
          <div className="mb-2 flex gap-1.5">
            <Select value={quizMode} onChange={(e) => { setQuizMode(e.target.value as typeof quizMode); setQuiz(null); }} className="w-auto" aria-label="Type de quiz">
              <option value="reconnaissance">Pinyin</option>
              <option value="traduction">Traduction</option>
              <option value="pinyin">Reconnaissance</option>
            </Select>
            <Button size="sm" variant="primary" onClick={newQuiz}>Nouvelle question</Button>
          </div>
          {quiz ? (
            <div>
              <p className="text-[13px]">{quiz.question}</p>
              <div className="mt-1.5 grid gap-1">
                {quiz.choices.map((choice) => (
                  <button
                    key={choice}
                    onClick={() => answerQuiz(choice)}
                    disabled={!!quizAnswer}
                    className={`rounded-[9px] border px-2.5 py-1.5 text-left text-[12.5px] ${quizAnswer === choice ? (choice === quiz.answer ? 'border-ok bg-ok-soft' : 'border-danger bg-danger-soft') : quizAnswer ? 'border-line opacity-70' : 'border-line hover:bg-surface-2'}`}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-[12px] text-ink-3">Lancez une question pour tester la reconnaissance.</p>
          )}
        </Card>
        <Card padding="md">
          <SectionHeader title="Tons du mandarin" />
          <ul className="space-y-0.5 text-[12px]">
            <li>1ᵉʳ ton : haut et plat — <span className="text-[14px]">mā</span></li>
            <li>2ᵉ ton : montant — <span className="text-[14px]">má</span></li>
            <li>3ᵉ ton : descendant-montant — <span className="text-[14px]">mǎ</span></li>
            <li>4ᵉ ton : descendant — <span className="text-[14px]">mà</span></li>
            <li>Ton neutre : léger et bref — <span className="text-[14px]">ma</span></li>
          </ul>
          <Button size="sm" variant="outline" className="mt-1.5" icon={<Volume2 size={13} />} onClick={() => onSpeak('妈 麻 马 骂 吗', 'zh')}>Écouter les tons</Button>
        </Card>
      </div>
    </div>
  );
}

/* --------------------------------- Modale --------------------------------- */

function NewCardModal({
  open, onClose, decks, onCreated,
}: {
  open: boolean;
  onClose: () => void;
  decks: Deck[];
  onCreated: () => void;
}) {
  const [form, setForm] = useState({ deckId: '', front: '', back: '', extra: '' });
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nouvelle flashcard"
      description="La carte sera due immédiatement puis révisée selon la répétition espacée."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button
            variant="primary"
            onClick={async () => {
              if (!form.deckId || !form.front.trim() || !form.back.trim()) {
                notify('Champs requis', { description: 'Deck, recto et verso sont nécessaires.', tone: 'error' });
                return;
              }
              await createCard({ deckId: form.deckId, front: form.front.trim(), back: form.back.trim(), extra: form.extra.trim() || undefined });
              notify('Flashcard créée', { tone: 'success' });
              setForm({ deckId: '', front: '', back: '', extra: '' });
              onCreated();
              onClose();
            }}
          >
            Créer
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Deck">
          <Select value={form.deckId} onChange={(e) => setForm({ ...form, deckId: e.target.value })}>
            <option value="">Choisir…</option>
            {decks.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </Field>
        <Field label="Recto"><Textarea rows={2} value={form.front} onChange={(e) => setForm({ ...form, front: e.target.value })} /></Field>
        <Field label="Verso"><Textarea rows={2} value={form.back} onChange={(e) => setForm({ ...form, back: e.target.value })} /></Field>
        <Field label="Complément (facultatif)"><Input value={form.extra} onChange={(e) => setForm({ ...form, extra: e.target.value })} placeholder="Exemple, note de prononciation…" /></Field>
      </div>
    </Modal>
  );
}
