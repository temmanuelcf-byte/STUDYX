import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Clock3,
  Filter,
  GraduationCap,
  Search,
  Sparkles,
} from 'lucide-react';
import { Badge } from '../../shared/components/Badge';
import { Button, Card, EmptyState, Input, Spinner } from '../../shared/components/ui';
import type { SessionIndex, StudyxSession } from '../../../sessions/types';
import { SessionRunner } from './SessionRunner';
import rawIndex from '../../../sessions/data/index.json';
import './sessions.css';

const index = rawIndex as SessionIndex;
const sessionModules = import.meta.glob<{ default: StudyxSession }>('../../../sessions/data/SX2-*.json');

const SUBJECT_ACCENTS: Record<string, string> = {
  math: '#43129A',
  fr: '#792EF0',
  pc: '#08B0D1',
  svt: '#2F8F6B',
  hg: '#B07A32',
  emc: '#8A5A44',
  en: '#2D6CDF',
  zh: '#B23A48',
  snt: '#126B7A',
  ses: '#7A5A00',
};

function accentFor(subjectId: string) {
  return SUBJECT_ACCENTS[subjectId] ?? '#43129A';
}

export function SessionsPage() {
  const { sessionId } = useParams();
  return (
    <div className="sx-scope">
      {sessionId ? <SessionDetail sessionId={sessionId} /> : <SessionLibrary />}
    </div>
  );
}

function SessionLibrary() {
  const [subject, setSubject] = useState('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return index.sessions.filter((entry) => {
      if (subject !== 'all' && entry.subject !== subject) return false;
      if (q && !`${entry.title} ${entry.chapter} ${entry.subjectLabel}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [subject, query]);

  const validated = index.sessions.filter((entry) => entry.status === 'validee');

  return (
    <div>
      <section className="sx-hero">
        <p className="sx-eyebrow">STUDYX Sessions · seconde générale</p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[25px] font-semibold leading-tight tracking-tight sm:text-[30px]">
              Réviser par séances, pas par pages.
            </h1>
            <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-white/80">
              Cent séances déclaratives, dix disciplines, quatre rythmes. Cours, schémas, exercices, indices et corrections
              détaillées sont reliés à Mastery, Mistakes, Brain et Flashcards.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className="sx-hero-chip"><GraduationCap size={12} /> {index.count} séances</span>
            <span className="sx-hero-chip"><CheckCircle2 size={12} /> {validated.length} prioritaires</span>
            <span className="sx-hero-chip"><Sparkles size={12} /> 10 matières</span>
          </div>
        </div>
      </section>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar flex gap-1 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSubject('all')}
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${subject === 'all' ? 'text-white' : 'sx-muted'}`}
            style={{
              background: subject === 'all' ? 'linear-gradient(120deg, #43129A, #792EF0)' : 'var(--sx-card)',
              borderColor: subject === 'all' ? 'transparent' : 'var(--sx-line)',
            }}
          >
            Toutes les matières
          </button>
          {index.subjects.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setSubject(entry.id)}
              className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${subject === entry.id ? 'text-white' : 'sx-muted'}`}
              style={{
                background: subject === entry.id ? accentFor(entry.id) : 'var(--sx-card)',
                borderColor: subject === entry.id ? 'transparent' : 'var(--sx-line)',
              }}
            >
              {entry.short}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 sm:w-64">
          <Search size={14} className="shrink-0 sx-muted" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher un chapitre…"
            aria-label="Rechercher une séance"
          />
          <Filter size={14} className="shrink-0 sx-muted" aria-hidden="true" />
        </div>
      </div>

      <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((entry) => {
          const accent = accentFor(entry.subject);
          return (
            <Link
              key={entry.id}
              to={`/sessions/${entry.id}`}
              className="sx-library-card"
              style={{ boxShadow: `inset 0 3px 0 ${accent}` }}
            >
              <div className="sx-card-top">
                <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color: accent }}>
                  {entry.subjectLabel}
                </span>
                <span className="text-[10px] font-semibold tabular-nums sx-muted">S{String(entry.order).padStart(2, '0')}</span>
              </div>
              <div>
                <h2 className="text-[13.5px] font-semibold leading-snug" style={{ color: 'var(--sx-ink, #15121D)' }}>{entry.title}</h2>
                <p className="mt-1 text-[11px] leading-snug sx-muted">{entry.chapter}</p>
              </div>
              <div className="sx-meta-row mt-auto">
                <span><Clock3 size={10} className="mr-0.5 inline" />{entry.minutes.standard} min</span>
                <span>{entry.id}</span>
                {entry.status === 'validee' ? (
                  <span className="sx-validated"><CheckCircle2 size={9} /> validée</span>
                ) : (
                  <span>complète</span>
                )}
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: accent }}>
                Ouvrir la séance <ArrowRight size={12} />
              </span>
            </Link>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="sx-empty mt-3">
          <p className="text-[13px] font-semibold">Aucune séance ne correspond à ce filtre.</p>
          <p className="mt-1 text-[11.5px] sx-muted">Efface la recherche ou choisis « Toutes les matières ».</p>
        </div>
      )}

      <Card padding="md" className="mt-3 border-dashed">
        <p className="text-[11px] leading-relaxed sx-muted">
          <strong style={{ color: 'var(--sx-violet-900, #43129A)' }}>Contenu original et vérifiable.</strong> Aucune source externe
          n’est citée sans vérification. Les dix séances prioritaires (la séance 01 de chaque matière) ont été relues et validées ;
          les autres sont complètes et validées automatiquement.
        </p>
      </Card>
    </div>
  );
}

function SessionDetail({ sessionId }: { sessionId: string }) {
  const entry = index.sessions.find((candidate) => candidate.id === sessionId);
  const [session, setSession] = useState<StudyxSession | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setSession(null);
    setError('');
    const key = Object.keys(sessionModules).find((candidate) => candidate.endsWith(`/${sessionId}.json`));
    if (!key) {
      setError('Cette séance est introuvable dans la bibliothèque locale.');
      return () => { active = false; };
    }
    void sessionModules[key]()
      .then((module) => {
        if (active) setSession(module.default);
      })
      .catch(() => {
        if (active) setError('Le fichier de la séance n’a pas pu être chargé.');
      });
    return () => { active = false; };
  }, [sessionId]);

  if (error) {
    return (
      <EmptyState
        title="Séance indisponible"
        description={error}
        action={<Link to="/sessions"><Button variant="primary">Retour à la bibliothèque</Button></Link>}
      />
    );
  }

  if (!session || !entry) {
    return (
      <Card padding="lg">
        <Spinner label="Chargement de la séance…" />
      </Card>
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link to="/sessions" className="inline-flex items-center gap-1 text-[11.5px] font-semibold sx-muted hover:underline">
          <ArrowLeft size={13} /> Toutes les séances
        </Link>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone="violet">{session.subject.label}</Badge>
          <Badge tone={session.status === 'validee' ? 'ok' : 'primary'}>
            {session.status === 'validee' ? 'Entièrement validée' : 'Complète'}
          </Badge>
          <Badge tone="default"><BookOpenCheck size={11} className="mr-0.5 inline" /> {session.id}</Badge>
        </div>
      </div>

      <header className="mb-4">
        <p className="section-title mb-1">Séance {String(session.order).padStart(2, '0')} · {session.chapter.title}</p>
        <h1 className="text-[22px] font-semibold leading-tight tracking-tight sm:text-[26px]">{session.title}</h1>
        <p className="mt-1 text-[12.5px] leading-relaxed sx-muted">
          {session.objectives.map((objective) => objective.text).join(' · ')}
        </p>
      </header>

      <SessionRunner session={session} />
    </div>
  );
}
