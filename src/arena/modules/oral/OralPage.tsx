import {
  Circle, Clock, Download, HelpCircle, Languages, Mic, MicOff, Pause, Play, Plus, RotateCcw,
  Save, Square, Text as TextIcon, Trash2, Volume2, Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from '../../shared/hooks/useLiveQuery';
import { getDB } from '../../core/database/db';
import type { OralMode, OralPlanSection, OralRecording, OralSession, Subject } from '../../core/types';
import { analyzeSpeech } from '../../intelligence';
import { formatDuration, uid } from '../../core/ids';
import { Badge } from '../../shared/components/Badge';
import {
  Button, Card, EmptyState, Field, Input, Modal, PageHeader, ProgressBar, SectionHeader, Select, Stat, Tabs, Textarea, useConfirm,
} from '../../shared/components/ui';
import { notify } from '../../core/store';
import { addTimelineEvent } from '../../core/database/timelineService';

const MODE_LABELS: Record<OralMode, { label: string; hint: string; lang: string }> = {
  francais: { label: 'Oral de français', hint: 'Lecture expressive + explication linéaire', lang: 'fr-FR' },
  expose: { label: 'Exposé', hint: 'Structure en trois temps, support visuel', lang: 'fr-FR' },
  anglais: { label: 'Anglais', hint: 'Entraînement à la prise de parole', lang: 'en-GB' },
  chinois: { label: 'Chinois', hint: 'Tons et prononciation', lang: 'zh-CN' },
  libre: { label: 'Libre', hint: 'Toute prise de parole', lang: 'fr-FR' },
};

const JURY_QUESTIONS = [
  'Pourquoi avoir choisi ce passage ?',
  'Quel est le registre dominant du texte et pourquoi ?',
  'Comment ce texte s’inscrit-il dans l’œuvre ou l’objet d’étude ?',
  'Quelle est la portée de cette scène pour l’ensemble du récit ?',
  'Pouvez-vous citer un autre passage qui éclaire celui-ci ?',
  'Quelle est la question que pose ce texte au lecteur ?',
];

type Tab = 'preparation' | 'entrainement' | 'historique';

export function OralPage() {
  const [tab, setTab] = useState<Tab>('preparation');
  const [session, setSession] = useState<OralSession | null>(null);
  const [sessions, setSessions] = useState<OralSession[]>([]);
  const [targetSec, setTargetSec] = useState(300);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [teleprompter, setTeleprompter] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(28);
  const [recording, setRecording] = useState(false);
  const [consent, setConsent] = useState(false);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [newSection, setNewSection] = useState({ title: '', durationSec: 60 });
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedRecording, setSelectedRecording] = useState<OralRecording | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { confirm } = useConfirm();

  const { data: subjects } = useLiveQuery<Subject[]>(() => getDB().subjects.orderBy('order').toArray());

  const speechRecognitionAvailable = useMemo(
    () => typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window),
    [],
  );
  const speechSynthesisAvailable = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const mediaRecorderAvailable = typeof MediaRecorder !== 'undefined';

  useEffect(()=>{let active=true;getDB().oralSessions.orderBy('createdAt').reverse().toArray().then(rows=>{if(!active)return;setSessions(rows);if(rows[0]){setSession(rows[0]);setTargetSec(rows[0].targetSec);}else void createSession();});return()=>{active=false;};},[]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!teleprompter || !running) return;
    const timer = window.setInterval(() => {
      if (scrollRef.current) scrollRef.current.scrollTop += scrollSpeed / 10;
    }, 100);
    return () => window.clearInterval(timer);
  }, [teleprompter, running, scrollSpeed]);

  useEffect(() => {
    return () => {
      mediaStream?.getTracks().forEach((t) => t.stop());
      recognitionRef.current?.stop();
    };
  }, [mediaStream]);

  async function createSession() {
    const newSession: OralSession = {
      id: uid('oral'),
      title: `Session ${new Date().toLocaleDateString('fr-FR',{timeZone:'Pacific/Tahiti'})}`,
      mode: 'expose',
      subjectId: null,
      plan: [
        { id: uid('sec'), title: 'Introduction', content: 'Accroche, problématique, annonce du plan.', durationSec: 45 },
        { id: uid('sec'), title: 'Développement', content: 'Deux ou trois arguments, exemples précis.', durationSec: 150 },
        { id: uid('sec'), title: 'Conclusion', content: 'Bilan et ouverture.', durationSec: 45 },
      ],
      targetSec: 240,
      juryQuestions: JURY_QUESTIONS.slice(0, 4),
      recordings: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await getDB().oralSessions.put(newSession);
    setSession(newSession);
    setSessions((prev) => [newSession, ...prev]);
    setTargetSec(newSession.targetSec);
  }

  async function saveSession(next: OralSession) {
    const updated = { ...next, updatedAt: Date.now() };
    await getDB().oralSessions.put(updated);
    setSession(updated);
    setSessions((prev) => [updated, ...prev.filter((s) => s.id !== updated.id)]);
  }

  async function startRecording() {
    if (!consent) {
      notify('Autorisation requise', { description: 'Cochez la case de consentement avant d’activer le microphone.', tone: 'error' });
      return;
    }
    if (!mediaRecorderAvailable) {
      notify('Enregistrement indisponible', { description: 'Votre navigateur ne prend pas en charge MediaRecorder.', tone: 'error' });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMediaStream(stream);
      const recorder = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '' });
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        await persistRecording(blob);
        stream.getTracks().forEach((t) => t.stop());
        setMediaStream(null);
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      setRunning(true);
      notify('Enregistrement démarré', { description: 'Audio stocké localement, supprimable à tout moment.', tone: 'success' });
    } catch (err) {
      notify('Microphone refusé', { description: (err as Error).message, tone: 'error' });
    }
  }

  function stopRecording() {
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
    setRunning(false);
  }

  async function persistRecording(blob: Blob) {
    if (!session) return;
    const analysis = transcript ? analyzeSpeech(transcript, elapsed * 1000) : null;
    const rec: OralRecording = {
      id: uid('rec'),
      createdAt: Date.now(),
      durationMs: elapsed * 1000,
      mimeType: blob.type || 'audio/webm',
      sizeBytes: blob.size,
      blob,
      transcript: transcript || undefined,
      wordCount: analysis?.wordCount,
      wordsPerMinute: analysis?.wordsPerMinute,
      repetitions: analysis?.repeatedStarts.reduce((s, r) => s + r.count, 0),
      hesitations: analysis?.fillers.reduce((s, f) => s + f.count, 0),
    };
    const updated = { ...session, recordings: [...session.recordings, rec] };
    await saveSession(updated);
    await addTimelineEvent({ module: 'oral', kind: 'enregistrement', title: `Enregistrement oral (${formatDuration(rec.durationMs)})`, detail: session.title, durationMs: rec.durationMs });
    setTranscript('');
    setElapsed(0);
    notify('Enregistrement sauvegardé', { description: `${formatDuration(rec.durationMs)} · ${Math.round(blob.size / 1024)} Ko`, tone: 'success' });
  }

  function toggleTranscription() {
    if (!speechRecognitionAvailable) {
      notify('Transcription indisponible', { description: 'La Web Speech API n’est pas disponible dans ce navigateur.', tone: 'error' });
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as { SpeechRecognition?: new () => never; webkitSpeechRecognition?: new () => never };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const recognition = new (Ctor as unknown as new () => {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      onresult: (event: { resultIndex: number; results: { length: number; [index: number]: { isFinal: boolean; 0: { transcript: string } } } }) => void;
      onerror: (e: { error: string }) => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    })();
    recognition.lang = session ? MODE_LABELS[session.mode].lang : 'fr-FR';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let text = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        text += event.results[i][0].transcript + ' ';
      }
      setTranscript((prev) => `${prev} ${text}`.trim());
    };
    recognition.onerror = (e) => {
      notify('Transcription interrompue', { description: e.error, tone: 'error' });
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    recognition.start();
    recognitionRef.current = recognition;
    setListening(true);
    notify('Transcription activée', {
      description: 'Selon votre navigateur, la reconnaissance vocale peut utiliser un service distant. Désactivez-la si vous préférez.',
      tone: 'info',
    });
  }

  function speakPlan() {
    if (!speechSynthesisAvailable || !session) {
      notify('Synthèse vocale indisponible', { tone: 'error' });
      return;
    }
    const text = session.plan.map((s) => `${s.title}. ${s.content}`).join(' ');
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = MODE_LABELS[session.mode].lang;
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
    notify('Lecture du plan', { description: 'Synthèse vocale locale du navigateur.', tone: 'info' });
  }

  async function deleteRecording(rec: OralRecording) {
    if (!session) return;
    const ok = await confirm({
      title: 'Supprimer cet enregistrement ?',
      description: 'Le fichier audio sera effacé définitivement d’IndexedDB. Cette action est irréversible.',
      confirmLabel: 'Supprimer définitivement',
      danger: true,
    });
    if (!ok) return;
    const updated = { ...session, recordings: session.recordings.filter((r) => r.id !== rec.id) };
    await saveSession(updated);
    setSelectedRecording(null);
    notify('Enregistrement supprimé', { tone: 'success' });
  }

  function exportResults() {
    if (!session) return;
    const payload = {
      format: 'studyx-oral',
      exportedAt: new Date().toISOString(),
      session: {
        ...session,
        recordings: session.recordings.map((r) => ({ ...r, blob: undefined, omitted: true })),
      },
      analysis: session.recordings.map((r) => ({
        id: r.id,
        duree_ms: r.durationMs,
        mots: r.wordCount,
        mots_par_minute: r.wordsPerMinute,
        repetitions: r.repetitions,
        hesitations: r.hesitations,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'studyx-oral.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('Résultats exportés', { description: 'Les pistes audio ne sont pas incluses dans l’export.', tone: 'success' });
  }

  const analysis = useMemo(() => (transcript ? analyzeSpeech(transcript, Math.max(elapsed, 1) * 1000) : null), [transcript, elapsed]);
  const progressPct = targetSec ? Math.min(100, Math.round((elapsed / targetSec) * 100)) : 0;
  const totalPlanSec = session?.plan.reduce((s, p) => s + p.durationSec, 0) ?? 0;

  return (
    <div>
      <PageHeader
        eyebrow="Module 04"
        title="STUDYX Oral"
        description="Préparer, chronométrer et s’écouter. L’analyse du débit est indicative : elle ne juge ni la personne ni les émotions."
        actions={
          <>
            <Button variant="outline" icon={<Download size={14} />} onClick={exportResults}>Exporter</Button>
            <Button variant="primary" icon={<Save size={14} />} onClick={() => session && saveSession(session)}>Enregistrer le plan</Button>
          </>
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Durée cible" value={formatDuration(targetSec * 1000)} hint={`Plan : ${formatDuration(totalPlanSec * 1000)}`} />
        <Stat label="Chrono" value={formatDuration(elapsed * 1000)} tone={progressPct > 100 ? 'danger' : 'primary'} hint={`${progressPct} % de la cible`} />
        <Stat label="Enregistrements" value={session?.recordings.length ?? 0} hint="Stockés localement" tone="violet" />
        <Stat label="Questions du jury" value={session?.juryQuestions.length ?? 0} hint="Entraînement à l’entretien" />
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'preparation', label: 'Préparation', icon: <TextIcon size={13} /> },
            { id: 'entrainement', label: 'Entraînement', icon: <Mic size={13} /> },
            { id: 'historique', label: 'Enregistrements', icon: <Volume2 size={13} />, badge: session?.recordings.length ?? 0 },
          ]}
        />
        <div className="flex items-center gap-1.5">
          <Select
            value={session?.mode ?? 'expose'}
            onChange={(e) => session && saveSession({ ...session, mode: e.target.value as OralMode })}
            className="w-auto"
            aria-label="Mode oral"
          >
            {Object.entries(MODE_LABELS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </Select>
          <Badge tone="primary">{MODE_LABELS[session?.mode ?? 'expose'].hint}</Badge>
        </div>
      </div>

      {tab === 'preparation' && session && (
        <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-3">
            <Card padding="md">
              <SectionHeader title="Titre de la session" />
              <Input value={session.title} onChange={(e) => setSession({ ...session, title: e.target.value })} onBlur={() => saveSession(session)} aria-label="Titre de la session" />
            </Card>

            <Card padding="md">
              <SectionHeader title="Plan oral" description="Chaque partie a une durée cible ; le total alimente le chronomètre." icon={<TextIcon size={15} />} />
              <div className="space-y-2">
                {session.plan.map((section, index) => (
                  <div key={section.id} className="rounded-[10px] border border-line p-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary-soft text-[10px] font-semibold text-primary-ink">{index + 1}</span>
                      <Input
                        value={section.title}
                        onChange={(e) => {
                          const plan = session.plan.map((s) => (s.id === section.id ? { ...s, title: e.target.value } : s));
                          setSession({ ...session, plan });
                        }}
                        onBlur={() => saveSession(session)}
                        aria-label={`Titre de la partie ${index + 1}`}
                      />
                      <Input
                        type="number"
                        min={10}
                        step={10}
                        value={section.durationSec}
                        onChange={(e) => {
                          const plan = session.plan.map((s) => (s.id === section.id ? { ...s, durationSec: Number(e.target.value) } : s));
                          setSession({ ...session, plan });
                        }}
                        onBlur={() => saveSession(session)}
                        className="w-20"
                        aria-label={`Durée de la partie ${index + 1}`}
                      />
                      <span className="text-[10.5px] text-ink-3">s</span>
                      <button
                        onClick={async () => {
                          const ok = await confirm({ title: 'Supprimer cette partie ?', description: 'Le plan sera mis à jour.', confirmLabel: 'Supprimer', danger: true });
                          if (!ok) return;
                          await saveSession({ ...session, plan: session.plan.filter((s) => s.id !== section.id) });
                        }}
                        className="text-ink-3 hover:text-danger"
                        aria-label="Supprimer la partie"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <Textarea
                      rows={2}
                      className="mt-1.5"
                      value={section.content}
                      onChange={(e) => {
                        const plan = session.plan.map((s) => (s.id === section.id ? { ...s, content: e.target.value } : s));
                        setSession({ ...session, plan });
                      }}
                      onBlur={() => saveSession(session)}
                      placeholder="Notes, arguments, exemples, citations…"
                      aria-label={`Contenu de la partie ${index + 1}`}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap items-end gap-1.5">
                <Field label="Nouvelle partie" className="flex-1">
                  <Input value={newSection.title} onChange={(e) => setNewSection({ ...newSection, title: e.target.value })} placeholder="Ex. Ouverture, transition…" />
                </Field>
                <Input
                  type="number"
                  min={10}
                  step={10}
                  value={newSection.durationSec}
                  onChange={(e) => setNewSection({ ...newSection, durationSec: Number(e.target.value) })}
                  className="w-20"
                  aria-label="Durée de la nouvelle partie"
                />
                <Button
                  variant="soft"
                  icon={<Plus size={13} />}
                  onClick={async () => {
                    if (!newSection.title.trim()) return;
                    const section: OralPlanSection = { id: uid('sec'), title: newSection.title.trim(), content: '', durationSec: newSection.durationSec };
                    await saveSession({ ...session, plan: [...session.plan, section] });
                    setNewSection({ title: '', durationSec: 60 });
                  }}
                >
                  Ajouter
                </Button>
              </div>
            </Card>

            <Card padding="md">
              <SectionHeader title="Questions du jury" description="Entraînement à l’entretien : répondez à voix haute avant de révéler." icon={<HelpCircle size={15} />} />
              <ul className="space-y-1.5">
                {session.juryQuestions.map((q, i) => (
                  <li key={q} className="rounded-[10px] border border-line px-2.5 py-2">
                    <p className={i === questionIndex ? 'text-[12.5px] font-medium' : 'text-[12.5px]'}>{q}</p>
                    <div className="mt-1 flex gap-1.5">
                      <Button size="sm" variant="ghost" onClick={() => setQuestionIndex(i)}>Répondre maintenant</Button>
                      <Button size="sm" variant="ghost" onClick={() => {
                        const utterance = new SpeechSynthesisUtterance(q);
                        utterance.lang = MODE_LABELS[session.mode].lang;
                        window.speechSynthesis.speak(utterance);
                      }} icon={<Volume2 size={12} />} disabled={!speechSynthesisAvailable}>Écouter</Button>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-[10.5px] text-ink-3">Question active : {questionIndex + 1}/{session.juryQuestions.length}.</p>
            </Card>
          </div>

          <div className="space-y-3">
            <Card padding="md">
              <SectionHeader title="Chronomètre" description="Aucune contrainte : le temps est un repère, pas une note." icon={<Clock size={15} />} />
              <Field label={`Durée cible : ${formatDuration(targetSec * 1000)}`}>
                <Input type="range" min={60} max={1200} step={30} value={targetSec} onChange={(e) => setTargetSec(Number(e.target.value))} className="h-8 p-0" />
              </Field>
              <p className="mt-2 text-center text-[30px] font-semibold tabular-nums">{formatDuration(elapsed * 1000)}</p>
              <ProgressBar value={elapsed} max={targetSec} tone={progressPct > 100 ? 'danger' : progressPct > 80 ? 'warn' : 'primary'} height={6} label="Progression du temps" />
              <div className="mt-2 flex justify-center gap-1.5">
                <Button variant="primary" icon={running ? <Pause size={14} /> : <Play size={14} />} onClick={() => setRunning((r) => !r)}>
                  {running ? 'Pause' : 'Démarrer'}
                </Button>
                <Button variant="outline" icon={<RotateCcw size={14} />} onClick={() => { setElapsed(0); setRunning(false); }}>Réinitialiser</Button>
              </div>
            </Card>

            <Card padding="md">
              <SectionHeader title="Options d’entraînement" />
              <div className="flex flex-col gap-1.5">
                <Button variant={teleprompter ? 'primary' : 'outline'} icon={<TextIcon size={14} />} onClick={() => setTeleprompter((v) => !v)}>
                  {teleprompter ? 'Téléprompteur actif' : 'Activer le téléprompteur'}
                </Button>
                <Button variant="outline" icon={<Volume2 size={14} />} onClick={speakPlan} disabled={!speechSynthesisAvailable}>
                  Lire le plan (synthèse vocale)
                </Button>
                <Button variant={listening ? 'danger' : 'outline'} icon={<Languages size={14} />} onClick={toggleTranscription} disabled={!speechRecognitionAvailable}>
                  {listening ? 'Arrêter la transcription' : 'Transcrire ma voix'}
                </Button>
                {(
                  <p className="text-[10.5px] leading-snug text-ink-3">
                    La transcription n’est pas disponible dans ce navigateur. Sur Chrome et Safari, elle peut dépendre d’un service distant :
                    STUDYX ne l’active qu’à votre demande explicite.
                  </p>
                )}
              </div>
            </Card>

            <Card padding="md" className="bg-surface-2">
              <p className="section-title mb-1">Ce que STUDYX ne fait pas</p>
              <ul className="space-y-0.5 text-[11px] leading-relaxed text-ink-3">
                <li>• Aucune analyse de l’apparence physique.</li>
                <li>• Aucune détection d’émotions à partir de la voix.</li>
                <li>• Aucune note ou classement automatique.</li>
                <li>• Les indicateurs sont des repères, pas des verdicts.</li>
              </ul>
            </Card>
          </div>
        </div>
      )}

      {tab === 'entrainement' && session && (
        <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
          <Card padding="md">
            <SectionHeader title="Espace d’entraînement" description="Chronomètre, enregistrement et téléprompteur réunis." icon={<Mic size={15} />} />
            <div className="rounded-[11px] border border-line bg-surface-2 p-3 text-center">
              <p className="text-[36px] font-semibold tabular-nums leading-none">{formatDuration(elapsed * 1000)}</p>
              <p className="mt-1 text-[11.5px] text-ink-3">
                cible {formatDuration(targetSec * 1000)} · {progressPct} %
              </p>
              <div className="mt-2"><ProgressBar value={elapsed} max={targetSec} tone={progressPct > 100 ? 'danger' : 'primary'} /></div>
            </div>

            <div className="mt-2.5 rounded-[11px] border border-line p-2.5">
              <label className="flex items-start gap-2 text-[12px] leading-relaxed text-ink-2">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
                <span>
                  J’autorise l’accès au microphone pour cet enregistrement. L’audio reste dans IndexedDB sur cet appareil et peut être supprimé définitivement.
                  {!mediaRecorderAvailable && ' MediaRecorder n’est pas disponible dans ce navigateur.'}
                </span>
              </label>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {!recording ? (
                <Button variant="primary" icon={<Circle size={14} />} onClick={startRecording} disabled={!consent}>
                  Enregistrer
                </Button>
              ) : (
                <Button variant="danger" icon={<Square size={13} />} onClick={stopRecording}>Arrêter et sauvegarder</Button>
              )}
              <Button variant="outline" icon={running ? <Pause size={14} /> : <Play size={14} />} onClick={() => setRunning((r) => !r)}>
                {running ? 'Pause chrono' : 'Reprendre le chrono'}
              </Button>
              <Button variant="ghost" icon={listening ? <MicOff size={14} /> : <Mic size={14} />} onClick={toggleTranscription} disabled={!speechRecognitionAvailable}>
                {listening ? 'Arrêter la transcription' : 'Transcrire'}
              </Button>
              {recording && <Badge tone="danger" icon={<Circle size={9} />}>enregistrement en cours</Badge>}
            </div>

            {teleprompter && (
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between">
                  <p className="section-title">Téléprompteur</p>
                  <div className="flex items-center gap-2 text-[10.5px] text-ink-3">
                    Vitesse
                    <input type="range" min={10} max={80} value={scrollSpeed} onChange={(e) => setScrollSpeed(Number(e.target.value))} className="h-3 w-24" aria-label="Vitesse de défilement" />
                  </div>
                </div>
                <div ref={scrollRef} className="h-56 overflow-y-auto rounded-[11px] border border-line bg-surface p-4 text-[17px] leading-[1.9]">
                  {session.plan.map((section) => (
                    <div key={section.id} className="mb-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-primary-ink">{section.title}</p>
                      <p>{section.content || '—'}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-3">
              <SectionHeader title="Transcription locale (si disponible)" description="Saisie manuelle possible : utile pour analyser un oral enregistré autrement." />
              <Textarea rows={4} value={transcript} onChange={(e) => setTranscript(e.target.value)} placeholder="La transcription s’affiche ici…" aria-label="Transcription" />
              <div className="mt-1 flex gap-1.5">
                <Button size="sm" variant="ghost" icon={<Wand2 size={12} />} onClick={() => setTranscript(transcript.trim())}>Nettoyer</Button>
                <span className="text-[10.5px] text-ink-3">{transcript.split(/\s+/).filter(Boolean).length} mot(s)</span>
              </div>
            </div>
          </Card>

          <div className="space-y-3">
            <Card padding="md">
              <SectionHeader title="Analyse indicative" description="Débit, répétitions et hésitations — jamais une évaluation certaine." />
              {analysis ? (
                <ul className="space-y-1.5 text-[12px]">
                  <li className="flex justify-between"><span className="text-ink-3">Mots</span><span className="tabular-nums font-medium">{analysis.wordCount}</span></li>
                  <li className="flex justify-between"><span className="text-ink-3">Débit</span><span className="tabular-nums font-medium">{analysis.wordsPerMinute} mots/min</span></li>
                  <li className="flex justify-between"><span className="text-ink-3">Phrase la plus longue</span><span className="tabular-nums font-medium">{analysis.longestSentenceWords} mots</span></li>
                  <li className="flex justify-between"><span className="text-ink-3">Hésitations détectées</span><span className="tabular-nums font-medium">{analysis.fillers.reduce((s, f) => s + f.count, 0)}</span></li>
                  <li className="flex justify-between"><span className="text-ink-3">Répétitions de début</span><span className="tabular-nums font-medium">{analysis.repeatedStarts.length}</span></li>
                </ul>
              ) : (
                <p className="text-[12px] text-ink-3">Activez la transcription ou saisissez un texte pour obtenir une analyse.</p>
              )}
              {analysis && (
                <ul className="mt-2 space-y-1">
                  {analysis.notes.map((note) => (
                    <li key={note} className="rounded-lg bg-surface-2 px-2 py-1 text-[11px] leading-snug text-ink-2">{note}</li>
                  ))}
                </ul>
              )}
            </Card>

            <Card padding="md">
              <SectionHeader title="Comparaison des tentatives" description="Durée et débit par enregistrement." />
              {session.recordings.length ? (
                <ul className="space-y-1">
                  {session.recordings.map((rec, i) => (
                    <li key={rec.id} className="flex items-center gap-2 rounded-lg border border-line px-2 py-1.5 text-[12px]">
                      <span className="text-ink-3">#{i + 1}</span>
                      <span className="tabular-nums">{formatDuration(rec.durationMs)}</span>
                      {rec.wordsPerMinute && <Badge>{rec.wordsPerMinute} m/min</Badge>}
                      <button className="ml-auto text-[11px] text-primary-ink hover:underline" onClick={() => setSelectedRecording(rec)}>Réécouter</button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12px] text-ink-3">Aucun enregistrement pour l’instant.</p>
              )}
            </Card>
          </div>
        </div>
      )}

      {tab === 'historique' && session && (
        <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
          <Card padding="md">
            <SectionHeader title="Enregistrements de la session" description="Réécoute locale. Suppression définitive possible à tout moment." icon={<Volume2 size={15} />} />
            {session.recordings.length ? (
              <ul className="space-y-2">
                {session.recordings.map((rec, index) => (
                  <li key={rec.id} className="rounded-[10px] border border-line p-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] font-medium">Tentative #{index + 1}</span>
                      <Badge>{formatDuration(rec.durationMs)}</Badge>
                      {rec.wordsPerMinute && <Badge tone="primary">{rec.wordsPerMinute} mots/min</Badge>}
                      <span className="ml-auto text-[10.5px] text-ink-3">{new Date(rec.createdAt).toLocaleString('fr-FR',{timeZone:'Pacific/Tahiti'})}</span>
                    </div>
                    <RecordingAudio blob={rec.blob}/>
                    {rec.transcript && (
                      <details className="mt-1">
                        <summary className="cursor-pointer text-[11px] font-medium text-ink-2">Transcription</summary>
                        <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-3">{rec.transcript}</p>
                      </details>
                    )}
                    <div className="mt-1">
                      <Button size="sm" variant="ghost" icon={<Trash2 size={12} />} onClick={() => deleteRecording(rec)}>Supprimer définitivement</Button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={<Mic size={17} />} title="Aucun enregistrement" description="Rendez-vous dans l’onglet Entraînement pour enregistrer une première tentative." />
            )}
          </Card>
          <div className="space-y-3">
            <Card padding="md">
              <SectionHeader title="Sessions enregistrées" />
              <ul className="space-y-1">
                {sessions.map((s) => (
                  <li key={s.id}>
                    <button
                      onClick={() => { setSession(s); setTargetSec(s.targetSec); setTab('preparation'); }}
                      className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] ${session?.id === s.id ? 'bg-primary-soft text-primary-ink' : 'hover:bg-surface-2'}`}
                    >
                      <span className="min-w-0 flex-1 truncate">{s.title}</span>
                      <Badge>{MODE_LABELS[s.mode].label}</Badge>
                      <span className="text-[10.5px] text-ink-3">{s.recordings.length} rec.</span>
                    </button>
                  </li>
                ))}
              </ul>
              <Button size="sm" variant="outline" icon={<Plus size={13} />} className="mt-1.5" onClick={createSession}>Nouvelle session</Button>
            </Card>
            <Card padding="md">
              <SectionHeader title="Données vocales" />
              <p className="text-[11.5px] leading-relaxed text-ink-3">
                Les pistes audio sont stockées dans IndexedDB, jamais envoyées. La sauvegarde complète de STUDYX inclut ces fichiers audio.
                La suppression est immédiate et définitive. Le navigateur peut demander une autorisation micro à chaque session.
              </p>
            </Card>
          </div>
        </div>
      )}

      <Modal
        open={!!selectedRecording}
        onClose={() => setSelectedRecording(null)}
        title="Réécoute"
        description={selectedRecording ? `${formatDuration(selectedRecording.durationMs)} · ${selectedRecording.wordsPerMinute ?? '—'} mots/min` : ''}
        footer={
          <>
            <Button variant="outline" onClick={() => setSelectedRecording(null)}>Fermer</Button>
            {selectedRecording && (
              <Button variant="danger" icon={<Trash2 size={13} />} onClick={() => deleteRecording(selectedRecording)}>Supprimer</Button>
            )}
          </>
        }
      >
        {selectedRecording && (
          <div className="space-y-2">
            <RecordingAudio blob={selectedRecording.blob}/>
            {selectedRecording.transcript && (
              <p className="rounded-lg bg-surface-2 px-2.5 py-2 text-[12px] leading-relaxed text-ink-2">{selectedRecording.transcript}</p>
            )}
            <ul className="text-[11.5px] text-ink-3">
              <li>Répétitions de début détectées : {selectedRecording.repetitions ?? 0}</li>
              <li>Hésitations indicatives : {selectedRecording.hesitations ?? 0}</li>
            </ul>
          </div>
        )}
      </Modal>
    </div>
  );
}

function RecordingAudio({blob}:{blob:Blob}){const[url,setUrl]=useState('');useEffect(()=>{if(!(blob instanceof Blob))return;const next=URL.createObjectURL(blob);setUrl(next);return()=>URL.revokeObjectURL(next);},[blob]);return <audio controls src={url||undefined} className="mt-1.5 h-8 w-full" preload="none"/>;}
