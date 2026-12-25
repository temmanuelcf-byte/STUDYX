import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, BookOpen, CalendarDays, ChartNoAxesCombined, CircleAlert, Clock3, Layers, Pause, Play, RotateCcw, Target, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { store } from '../../legacy/core/store.js';
import { subName } from '../../legacy/data/index.js';
import { isAnswerCorrect } from '../../sessions/engine.mjs';
import { sessionIndex } from '../../sessions/catalog';
import { Tex } from '../../arena/shared/components/Math';
import { CardRenderer } from '../../arena/modules/flashcards/CardRenderer';
import { adaptRemaining, type DailyPlan, type LearningActivity, type Response, type SessionProgress } from './plan';
import { dailyState, overview, prepareDaily, publishEvidence, saveDaily } from './service';
import './daily.css';

const modes = [[15,'Express'],[30,'Standard'],[45,'Approfondie'],[60,'Complète']] as const;
const activityNames = { rappel:'Rappel actif', carte:'Flashcard', exercice:'Exercice', evaluation:'Mini-évaluation' };
const weekday = new Intl.DateTimeFormat('fr-FR', { weekday:'short', timeZone:'UTC' });
const shortDate = new Intl.DateTimeFormat('fr-FR', { day:'numeric', month:'short', timeZone:'UTC' });
const dateValue = (date: string) => new Date(date + 'T12:00:00Z');
const elapsedLabel = (seconds: number) => seconds >= 60 ? Math.round(seconds / 60) + ' min' : seconds + ' s';
const cardRatings = ['À revoir', 'Difficile', 'Bien', 'Facile'] as const;

export function DailyLearning({today, greeting, dateLabel}: {today: string; greeting: string; dateLabel: string}) {
  const workspace = store.state;
  const persist = (change: Parameters<typeof saveDaily>[0]) => saveDaily(change, workspace);
  const data = dailyState();
  const summary = overview(today, Date.now());
  const current = data.progress;
  const [chosenMinutes, setChosenMinutes] = useState<number>();
  const minutes = chosenMinutes ?? data.preferences.minutes ?? summary.recommendation;
  const setMinutes = setChosenMinutes;
  const [custom, setCustom] = useState(!modes.some(([value]) => value === minutes));
  const [subjects, setSubjects] = useState(data.preferences.subjects);
  const [prepared, setPrepared] = useState<{ key: string; plan: DailyPlan; partial: boolean }>();
  const [error, setError] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reportId, setReportId] = useState('');
  const [adjusting, setAdjusting] = useState(false);
  const [revision, retry] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const lock = useRef(false);
  const ready = Boolean(store.state.studentOS?.tables);
  const validMinutes = Number.isInteger(minutes) && minutes >= 5 && minutes <= 90;
  const rested = data.preferences.rest === today;
  const subjectKey = subjects.join(',');
  const stamp = [today, minutes, subjectKey, summary.cards.length, summary.mastery, summary.upcoming.map(event => event.id + event.date + event.title).join(','), summary.source,
    summary.courses.map(course => course.subject + ':' + course.startMinute).join(','), data.history[0]?.id, revision].join('|');
  const plan = prepared?.key === stamp ? prepared.plan : undefined;
  const last = data.history[0];
  const report = data.history.find(row => row.id === reportId) ?? (!current && last?.plan.date === today ? last : undefined);

  useEffect(() => {
    if (!validMinutes || !ready || rested || (current && !adjusting)) return;
    let active = true;
    setPreviewError('');
    prepareDaily(today, Date.now(), minutes, subjectKey ? subjectKey.split(',') : []).then(result => {
      if (active) setPrepared({ key: stamp, ...result });
    }).catch(() => {
      if (active) setPreviewError('Le programme n’a pas pu être préparé.');
    });
    return () => { active = false; };
  }, [stamp, ready, validMinutes, rested, current?.id, adjusting, today, minutes, subjectKey]);

  const focusHeading = () => requestAnimationFrame(() => heading.current?.focus());
  async function act(run: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try { await run(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'La sauvegarde locale a échoué.'); }
    finally { lock.current = false; setBusy(false); }
  }
  async function syncResponse(session: SessionProgress, response: Response) {
    await publishEvidence(session, response, workspace);
    const link = (entry: SessionProgress) => entry.id === session.id
      ? { ...entry, responses: entry.responses.map(row => row.activityId === response.activityId ? {...row, linked:true} : row) }
      : entry;
    await persist(state => ({ ...state, progress:state.progress && link(state.progress), history:state.history.map(link) }));
  }
  async function start() {
    if (!plan?.activities.length) return;
    const session: SessionProgress = { id:crypto.randomUUID(), plan, status:'active', responses:[], index:0 };
    await persist(state => ({ ...state, preferences:{ ...state.preferences, minutes, subjects }, progress:session }));
    setReportId('');
    focusHeading();
  }
  async function respond(response: Response) {
    if (!current) return;
    const result = await persist(state => {
      const session = state.progress;
      if (!session || session.id !== current.id || session.responses.some(row => row.activityId === response.activityId)) {
        throw new Error('Cette réponse est déjà enregistrée.');
      }
      const responses = [...session.responses, response];
      return { ...state, progress:{...session, responses, plan:adaptRemaining(session.plan, session.index, responses)} };
    });
    try { await syncResponse(result.progress!, response); }
    catch { setError('Ta réponse est sauvegardée. Tu pourras réessayer la mise à jour des autres outils.'); }
  }
  async function finish(session: SessionProgress) {
    const finished = { ...session, status:'finished' as const, finishedAt:Date.now() };
    await persist(state => ({ ...state, progress:undefined,
      history:session.responses.length ? [finished,...state.history].slice(0,365) : state.history }));
    setReportId(session.responses.length ? session.id : '');
    if (session.responses.length) await syncTimeline(finished);
    requestAnimationFrame(() => document.getElementById('daily-report-title')?.focus());
  }
  async function syncTimeline(session: SessionProgress) {
    const { addTimelineEvent } = await import('../../arena/core/database/timelineService');
    if (store.state !== workspace) throw new Error('L’espace actif a changé.');
    await addTimelineEvent({
      id:'daily:' + session.id, module:'sessions', kind:'seance', title:'Révisions du jour',
      detail:session.responses.length + ' activités réalisées',
      durationMs:session.responses.reduce((sum, item) => sum + item.elapsed, 0), at:session.finishedAt,
    });
    await persist(state => ({ ...state, history:state.history.map(row => row.id === session.id ? {...row,linked:true} : row) }));
  }
  async function move() {
    if (!current) return;
    if (current.index + 1 >= current.plan.activities.length) return finish(current);
    await persist(state => ({ ...state, progress:{ ...current, index:current.index + 1 } }));
    focusHeading();
  }
  async function adjust() {
    if (!current || !plan) return;
    const completed = current.plan.activities.slice(0, current.index + 1);
    const oldIds = new Set(completed.map(item => item.id));
    const spent = completed.reduce((sum, item) => sum + item.seconds, 0);
    let remaining = minutes * 60 - spent;
    const activities = [...completed];
    for (const item of plan.activities) {
      if (oldIds.has(item.id) || remaining < item.seconds) continue;
      activities.push(item);
      remaining -= item.seconds;
    }
    await persist(state => ({ ...state, preferences:{ ...state.preferences, minutes, subjects },
      progress:{ ...current, plan:{...current.plan, minutes, activities} } }));
    setAdjusting(false);
  }
  async function retryLinks(session: SessionProgress) {
    for (const response of session.responses.filter(row => !row.linked)) await syncResponse(session,response);
    if (session.finishedAt && !session.linked) await syncTimeline(session);
  }
  function changeStatus(status: 'active' | 'paused') {
    if (!current) return;
    void act(async () => {
      await persist(state => ({ ...state, progress:{...current,status} }));
      setAdjusting(false);
      focusHeading();
    });
  }

  return <div className="daily-learning">
    <section className="nx-hero daily-hero">
      <div className="nx-horizon" aria-hidden="true"/>
      <div className="nx-hero-copy">
        <time dateTime={today}>{dateLabel}</time>
        <p className="daily-greeting">{greeting}</p>
        <h1>{summary.holiday ? 'Réviser pendant les vacances' : 'Révisions du jour'}</h1>
        <p>{current ? 'Reprends là où tu en étais, à ton rythme.' : rested ? 'Journée de repos. Tu peux reprendre quand tu veux.' :
          summary.holiday ? 'Consolide quelques notions si tu en as envie.' : 'Un programme basé sur tes cours, tes échéances et tes réponses.'}</p>
        {current?.status === 'active' ? <button className="nx-button" type="button" onClick={() => changeStatus('paused')} disabled={busy}><Pause size={17}/>Suspendre la séance</button>
          : current ? <button className="nx-primary" type="button" onClick={() => changeStatus('active')} disabled={busy}><Play size={17}/>Reprendre mes révisions</button>
          : rested ? <button className="nx-button" type="button" onClick={() => void act(async () => {
            await persist(state => ({ ...state, preferences:{...state.preferences, rest:undefined} }));
          })}><RotateCcw size={17}/>Réactiver le programme</button>
          : <button className="nx-primary" type="button" disabled={busy || !plan?.activities.length} onClick={() => void act(start)}>
            <Play size={17}/>Commencer mes révisions
          </button>}
      </div>
    </section>
    {error && <p className="daily-error" role="alert">{error}</p>}
    {current?.status === 'active' && current.plan.activities[current.index] && <ActivityPlayer
      key={current.plan.activities[current.index].id}
      session={current}
      heading={heading}
      busy={busy}
      onRespond={response => void act(() => respond(response))}
      onNext={() => void act(move)}
      />}
    {report && <Report session={report} busy={busy} onRetry={() => void act(() => retryLinks(report))}/>}
    <div className="daily-grid">
      <section className="nx-widget daily-program" aria-labelledby="daily-plan-title">
        <h2 id="daily-plan-title" ref={current?.status !== 'active' ? heading : undefined} tabIndex={-1}><Target size={19}/>Programme personnalisé</h2>
        {current && <p>{current.responses.length} / {current.plan.activities.length} activités réalisées · {current.plan.minutes} min prévues</p>}
        {current?.status === 'paused' && <div className="daily-actions">
          <button type="button" className="nx-button" onClick={() => {setMinutes(current.plan.minutes);setAdjusting(!adjusting);}}>{adjusting ? 'Annuler la modification' : 'Modifier la séance'}</button>
          <button type="button" className="nx-button" disabled={busy} onClick={() => void act(() => finish(current))}>{current.responses.length ? 'Terminer et voir le bilan' : 'Quitter cette séance'}</button>
        </div>}
        {current?.responses.some(row => !row.linked) && <button className="nx-button" type="button" disabled={busy} onClick={() => void act(() => retryLinks(current))}>Mettre à jour Mastery et Mistakes</button>}
        {!rested && (!current || adjusting) && <>
          <div className="daily-modes" role="group" aria-label="Durée de révision">
            {modes.map(([value, name]) => <button key={value} type="button" className="nx-button" aria-pressed={!custom && value === minutes}
              onClick={() => {setCustom(false);setMinutes(value);}}><b>{value} min</b><span>{name}</span></button>)}
            <button type="button" className="nx-button" aria-pressed={custom} onClick={() => setCustom(true)}>Personnalisée</button>
          </div>
          {custom && <label className="daily-field">Durée en minutes (5 à 90)<input type="number" min={5} max={90} value={minutes || ''} onChange={event => setMinutes(Number(event.target.value))}/></label>}
          <p><Clock3 size={15} aria-hidden="true"/> {summary.recommendation} min conseillées · {summary.source}{summary.holiday ? ' · vacances configurées' : ''}</p>
          <details className="daily-subjects">
            <summary>{subjects.length ? subjects.length + (subjects.length === 1 ? ' matière sélectionnée' : ' matières sélectionnées') : 'Choisir les matières'}</summary>
            <div>{sessionIndex.subjects.map(subject => <label key={subject.id}>
              <input type="checkbox" checked={subjects.includes(subject.id)} onChange={event => setSubjects(event.target.checked
                ? [...subjects, subject.id] : subjects.filter(id => id !== subject.id))}/>{subject.label}
            </label>)}</div>
            <small>Sans sélection, STUDYX utilise les matières disponibles selon tes priorités.</small>
          </details>
          {adjusting ? <button type="button" className="nx-primary" disabled={busy || !plan?.activities.length} onClick={() => void act(adjust)}>Enregistrer le nouveau programme</button>
            : <button type="button" className="nx-button" disabled={busy} onClick={() => void act(async () => {
              await persist(state => ({...state, preferences:{...state.preferences,rest:today}}));
            })}>Prendre un jour de repos</button>}
          {previewError || prepared?.key === stamp && prepared.partial ? <p role="status">{previewError || 'Certains chapitres sont indisponibles. Le programme utilise les contenus accessibles.'} <button type="button" className="nx-button" onClick={() => retry(value => value + 1)}>Réessayer</button></p> : null}
          {!validMinutes ? <p>Choisis entre 5 et 90 minutes.</p>
            : !plan && !previewError ? <p role="status">Préparation du programme…</p>
            : plan && !plan.activities.length ? <p>Aucune activité disponible pour cette sélection.</p> : null}
        </>}
        {(current?.plan ?? plan)?.activities.length > 0 && !rested && <ProgramPreview activities={(current?.plan ?? plan)!.activities}/>}
      </section>
      <aside className="daily-insights" aria-label="Priorités de révision">
        <section className="nx-widget daily-metrics">
          <h2><BookOpen size={19}/>Mes connaissances</h2>
          <div>
            <Link to="/mastery"><Target size={18}/><span>Maîtrise globale</span><strong>{summary.mastery === null ? 'Non évaluée' : summary.mastery + ' %'}</strong></Link>
            <Link to="/memoire"><Layers size={18}/><span>Flashcards à revoir</span><strong>{summary.cards.length}</strong></Link>
            <Link to="/mastery"><CircleAlert size={18}/><span>Notions fragiles</span><strong>{summary.weak.length}</strong></Link>
          </div>
          {summary.retention !== null && <p>Rétention estimée des cartes · {summary.retention} %</p>}
          {summary.evaluated.length > 0 && <p>{summary.evaluated.length} notions évaluées · {Math.max(0, summary.concepts.length - summary.evaluated.length)} non évaluées</p>}
          {summary.weak.slice(0, 3).map(row => <p key={row.conceptId}>{summary.concepts.find(concept => concept.id === row.conceptId)?.title || subName(row.subjectId)} · {row.score} %</p>)}
        </section>
        <section className="nx-widget daily-deadlines">
          <h2><CalendarDays size={19}/>Prochains contrôles et devoirs</h2>
          {summary.upcoming.length ? <ul>{summary.upcoming.slice(0,5).map(event => <li key={event.id}>
            <Link to={event.type === 'controle' ? '/echeances' : '/devoirs'}><time dateTime={event.date}>{shortDate.format(dateValue(event.date))}</time><span>{event.title}</span><ArrowRight size={15}/></Link>
          </li>)}</ul> : <p>Aucune échéance enregistrée dans les sept prochains jours.</p>}
          <Link to="/emploi-du-temps">Ouvrir mon planning <ArrowRight size={15}/></Link>
        </section>
      </aside>
    </div>
    <section className="nx-widget daily-week">
      <h2><ChartNoAxesCombined size={19}/>Progression sur sept jours</h2>
      <p>{summary.week.some(row => row.count) ? summary.week.reduce((sum, row) => sum + row.count, 0) + ' activités · ' +
        elapsedLabel(summary.week.reduce((sum, row) => sum + row.seconds, 0)) + ' de réponse active' : 'Ton activité apparaîtra ici après tes premières réponses.'}</p>
      {summary.verifiedErrors > 0 && <p>{summary.verifiedErrors} erreurs corrigées puis vérifiées.</p>}
      <ul>{summary.week.map(row => <li key={row.day}>
        <time dateTime={row.day}>{weekday.format(dateValue(row.day))}</time>
        <span className="daily-bar" aria-hidden="true" style={{'--daily-fill': (row.count / Math.max(1,...summary.week.map(day => day.count))) * 100 + '%'} as React.CSSProperties}/>
        <span>{row.count}</span>
      </li>)}</ul>
      {data.history.length > 0 && <details><summary>Historique des séances</summary><ul className="daily-history">{data.history.slice(0,30).map(session => <li key={session.id}><button
        type="button" className="nx-button" onClick={() => {setReportId(session.id);requestAnimationFrame(() => document.getElementById('daily-report-title')?.focus());}}>
        {shortDate.format(dateValue(session.plan.date))} · {session.responses.length} activités
      </button></li>)}</ul></details>}
    </section>
    <div className="daily-actions"><Link className="nx-button" to="/ia-suite?import=1"><Upload size={17}/>Importer un cours</Link><Link className="nx-button" to="/sessions"><BookOpen size={17}/>Toutes les séances</Link></div>
  </div>;
}

function ProgramPreview({activities}: {activities: LearningActivity[]}) {
  const first = activities.find(item => item.kind === 'rappel');
  const cards = activities.filter(item => item.kind === 'carte');
  const exercises = activities.filter(item => item.kind === 'exercice');
  const evaluations = activities.filter(item => item.kind === 'evaluation');
  const groups = [
    first && { title:'Rappel actif', detail:subName(first.subject) + ' · ' + first.title, reason:first.reason },
    cards.length > 0 && { title:'Flashcards', detail:cards.length + ' cartes', reason:cards[0].reason },
    exercises.length > 0 && { title:'Exercices et correction', detail:exercises.length + ' activités', reason:[...new Set(exercises.map(item => item.reason))].slice(0,3).join(' ') },
    evaluations.length > 0 && { title:'Mini-évaluation', detail:evaluations.length + (evaluations.length === 1 ? ' question' : ' questions'), reason:'Vérifier ce que tu peux appliquer sans indice.' },
  ].filter(Boolean) as {title:string; detail:string; reason:string}[];
  return <ol className="daily-sequence">{groups.map(group => <li key={group.title}><div><strong>{group.title}</strong><span>{group.detail}</span></div><small>{group.reason}</small></li>)}</ol>;
}

function ActivityPlayer({session, heading, busy, onRespond, onNext}: {
  session: SessionProgress; heading: React.RefObject<HTMLHeadingElement>; busy: boolean;
  onRespond: (response:Response) => void; onNext: () => void;
}) {
  const activity = session.plan.activities[session.index];
  const response = session.responses.find(row => row.activityId === activity.id);
  const [given, setGiven] = useState('');
  const [hints, setHints] = useState(0);
  const [revealed, reveal] = useState(false);
  const activeSince = useRef(0);
  const elapsed = useRef(0);
  useEffect(() => {
    activeSince.current = document.hidden ? 0 : Date.now();
    const update = () => {
      if (activeSince.current) elapsed.current += Date.now() - activeSince.current;
      activeSince.current = document.hidden ? 0 : Date.now();
    };
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  const duration = () => elapsed.current + (activeSince.current ? Date.now() - activeSince.current : 0);
  const card = activity.kind === 'carte' ? {...activity.card, type:activity.card.cardType} : undefined;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (activity.kind === 'carte' || response || !given.trim()) return;
    onRespond({ activityId:activity.id, given, correct:isAnswerCorrect(activity, given), elapsed:duration(), hints, linked:false });
  }

  return <section className="nx-widget daily-player" aria-labelledby="daily-activity">
    <div className="daily-player-top"><span>{activityNames[activity.kind]}{activity.subject ? ' · ' + subName(activity.subject) : ''}</span>
      <span>{session.index + 1} / {session.plan.activities.length}</span></div>
    <progress aria-label="Activités terminées" value={session.responses.length} max={session.plan.activities.length}/>
    <h2 id="daily-activity" tabIndex={-1} ref={heading}>{activity.title}</h2>
    <p>{activity.reason}</p>
    {card ? <>
      <div className="daily-prompt"><CardRenderer card={card} side="front"/></div>
      {(revealed || response) && <div className="daily-correction"><CardRenderer card={card} side="back"/></div>}
      {!response && !revealed && <button type="button" className="nx-primary" onClick={() => reveal(true)}>Révéler la réponse</button>}
      {!response && revealed && <div className="daily-actions" aria-label="Évaluer ton rappel">{cardRatings.map((label, index) => <button
        key={label} type="button" className="nx-button" disabled={busy} onClick={() => onRespond({activityId:activity.id,
          given:label, correct:index >= 2, rating:(index + 1) as Response['rating'], elapsed:duration(), hints:0, linked:false})}>{label}</button>)}</div>}
    </> : activity.kind !== 'carte' && <>
      <p className="daily-prompt">{activity.prompt}</p>
      {activity.latex && <Tex>{activity.latex}</Tex>}
      {!response && <form onSubmit={submit}>
        {activity.choices?.length ? <fieldset className="daily-choices"><legend>Choisis ta réponse</legend>{activity.choices.map((choice, index) =>
          <label key={index}><input type="radio" name="daily-answer" checked={given === choice} onChange={() => setGiven(choice)}/>{choice}</label>)}</fieldset>
          : <label className="daily-field">Ta réponse<input maxLength={3000} value={given} onChange={event => setGiven(event.target.value)}/></label>}
        {hints > 0 && <ul>{activity.hints.slice(0,hints).map((hint,index) => <li key={index}>{hint}</li>)}</ul>}
        <div className="daily-actions">{hints < activity.hints.length && <button className="nx-button" type="button" onClick={() => setHints(hints+1)}>Afficher un indice</button>}
          <button className="nx-primary" type="submit" disabled={busy || !given.trim()}>Valider ma réponse</button></div>
      </form>}
      {response && (activity.kind === 'evaluation' ? <p role="status">Réponse enregistrée. Correction dans le bilan.</p>
        : revealed ? <Correction activity={activity} response={response}/>
        : <button type="button" className="nx-button" onClick={() => reveal(true)}>Voir la correction</button>)}
    </>}
    {response && <button type="button" className="nx-primary daily-next" disabled={busy} onClick={onNext}>
      {session.index >= session.plan.activities.length - 1 ? 'Terminer et voir le bilan' : 'Activité suivante'} <ArrowRight size={17}/>
    </button>}
  </section>;
}

function Correction({activity,response}: {activity: Extract<LearningActivity, {kind:'rappel'|'exercice'|'evaluation'}>; response:Response}) {
  return <div className="daily-correction">
    <strong>{response.correct ? 'Réponse correcte' : 'Réponse à revoir'}</strong>
    <p>Ta réponse · {response.given}</p><p>Réponse attendue · {activity.answer}</p>
    <ul>{activity.correction.map((line, index) => <li key={index}>{line}</li>)}</ul>
  </div>;
}

function Report({session,busy,onRetry}: {session:SessionProgress;busy:boolean;onRetry:()=>void}) {
  const assessed = session.responses.filter(row => !row.rating);
  const cards = session.responses.filter(row => !!row.rating);
  const correct = assessed.filter(row => row.correct).length;
  return <section className="nx-widget daily-report" aria-labelledby="daily-report-title">
    <h2 id="daily-report-title" tabIndex={-1}><ChartNoAxesCombined size={19}/>Bilan des révisions</h2>
    <p>{session.responses.length} / {session.plan.activities.length} activités terminées · {elapsedLabel(Math.round(session.responses.reduce((sum, item) => sum + item.elapsed, 0) / 1000))} de réponse active</p>
    {assessed.length > 0 && <p><strong>{correct} / {assessed.length}</strong> questions réussies. {assessed.filter(row => row.correct && !row.hints).length} sans indice.</p>}
    {cards.length > 0 && <p>{cards.length} cartes autoévaluées · {cards.filter(row => row.correct).length} bien rappelées.</p>}
    {(session.responses.some(row => !row.linked) || !session.linked) && <button type="button" className="nx-button" onClick={onRetry} disabled={busy}>Réessayer la mise à jour du suivi</button>}
    {session.plan.activities.map(activity => {
      const item = session.responses.find(row => row.activityId === activity.id);
      if (!item || activity.kind === 'carte') return null;
      return <details key={activity.id}><summary>{item.correct ? 'Réussi' : 'À revoir'} · {activity.prompt}</summary><Correction activity={activity} response={item}/></details>;
    })}
    {assessed.length > 0 && <ul aria-label="Résultats par matière">{[...new Set(assessed.map(answer =>
      session.plan.activities.find(activity => activity.id === answer.activityId)?.subject).filter(Boolean))].map(subject => {
      const ids = new Set(session.plan.activities.filter(activity => activity.subject === subject).map(activity => activity.id));
      const results = assessed.filter(answer => ids.has(answer.activityId));
      return <li key={subject}>{subName(subject)} · {results.filter(answer => answer.correct).length}/{results.length}</li>;
    })}</ul>}
    {assessed.some(row => !row.correct) && <Link to="/mistakes">Revoir mes erreurs <ArrowRight size={15}/></Link>}
  </section>;
}
