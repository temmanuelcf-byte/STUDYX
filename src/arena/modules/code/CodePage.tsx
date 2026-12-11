import {store} from '../../../legacy/core/store.js';
import {
  Check, Download, Eye, FileCode2, FolderOpen, Lightbulb, Play, Plus, RotateCcw, Save, Square, Terminal, Trash2, Upload, Wrench,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { EditorView } from '@codemirror/view';
import { useLiveQuery } from '../../shared/hooks/useLiveQuery';
import { getDB } from '../../core/database/db';
import type { CodeFile, CodeLang, CodeProject } from '../../core/types';
import { uid } from '../../core/ids';
import { getPyRunner, type PyMessage } from './pyRunner';
import { CODE_EXERCISES, NOTES_CSV, type CodeExercise } from './codeExercises';
import { recordAttempt } from '../../core/services/attemptService';
import { Badge } from '../../shared/components/Badge';
import {
  Button, Card, EmptyState, Field, Input, Modal, PageHeader, SectionHeader, Select, Tabs, useConfirm,
} from '../../shared/components/ui';
import { notify } from '../../core/store';
import { addTimelineEvent } from '../../core/database/timelineService';
import { writeFileDownload } from '../../shared/utils/download';

type Tab = 'editeur' | 'exercices' | 'projets';

const LANG_EXT: Record<CodeLang, string> = { python: 'py', html: 'html', css: 'css', javascript: 'js' };

const EXTENSIONS = { python: () => python(), html: () => html(), css: () => css(), javascript: () => javascript() };

const SNIPPETS: Array<{ label: string; code: string; lang: CodeLang }> = [
  { label: 'Afficher', code: 'print("Bonjour")\n', lang: 'python' },
  { label: 'Boucle for', code: 'for i in range(5):\n    print(i)\n', lang: 'python' },
  { label: 'Condition', code: 'if x > 0:\n    print("positif")\nelse:\n    print("négatif")\n', lang: 'python' },
  { label: 'Fonction', code: 'def f(x):\n    return x * 2\n', lang: 'python' },
  { label: 'Liste', code: 'notes = [12, 15, 9]\nprint(sum(notes) / len(notes))\n', lang: 'python' },
  { label: 'Lecture CSV', code: 'import csv\nwith open("notes.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        print(row)\n', lang: 'python' },
  { label: 'Bouton HTML', code: '<button id="btn">Cliquer</button>\n<script>\ndocument.getElementById("btn").onclick = () => alert("ok");\n<\/script>\n', lang: 'html' },
];

export function CodePage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'editeur';
  const [projects, setProjects] = useState<CodeProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [activeFileId, setActiveFileId] = useState<string>('');
  const [output, setOutput] = useState<Array<{ kind: 'out' | 'err' | 'sys'; text: string }>>([]);
  const [running, setRunning] = useState(false);
  const [pyStatus, setPyStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [stdinValue, setStdinValue] = useState('');
  const [inputRequested, setInputRequested] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [exercise, setExercise] = useState<CodeExercise>(CODE_EXERCISES[0]);
  const [exerciseCode, setExerciseCode] = useState(CODE_EXERCISES[0].starter);
  const [hintLevel, setHintLevel] = useState(0);
  const [exerciseResult, setExerciseResult] = useState<{ passed: boolean; log: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const [newFileOpen, setNewFileOpen] = useState(false);
  const runner = useRef(getPyRunner());
  const { confirm } = useConfirm();
  const outputRef = useRef<HTMLDivElement>(null);

  const { data: storedProjects } = useLiveQuery<CodeProject[]>(() => getDB().codeProjects.toArray());

  useEffect(() => {
    if (storedProjects.length && !projects.length) {
      setProjects(storedProjects);
      setActiveProjectId(storedProjects[0].id);
      setActiveFileId(storedProjects[0].activeFileId ?? storedProjects[0].files[0]?.id ?? '');
    }
  }, [storedProjects, projects.length]);

  useEffect(() => {
    if (tab === 'exercices') {
      setExerciseCode(exercise.starter);
      setHintLevel(0);
      setExerciseResult(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise.id, tab]);

  useEffect(() => {
    const unsubscribe = runner.current.onMessage((message: PyMessage) => {
      if (message.type === 'status') {
        setOutput((o) => [...o.slice(-499), { kind: 'sys', text: message.text ?? '' }]);
      } else if (message.type === 'ready') {
        setPyStatus('ready');
        setOutput((o) => [...o.slice(-499), { kind: 'sys', text: `Runtime Python prêt (Pyodide ${message.version}).` }]);
      } else if (message.type === 'init-error') {
        setPyStatus('error');
        setOutput((o) => [...o.slice(-499), { kind: 'err', text: `Téléchargement impossible : ${message.message}. Vérifiez votre connexion pour ce premier lancement.` }]);
      } else if (message.type === 'stdout') {
        setOutput((o) => [...o.slice(-499), { kind: 'out', text: message.text ?? '' }]);
      } else if (message.type === 'stderr') {
        setOutput((o) => [...o.slice(-499), { kind: 'err', text: message.text ?? '' }]);
      } else if (message.type === 'error') {
        setOutput((o) => [...o.slice(-499), { kind: 'err', text: message.message ?? 'Erreur inconnue' }]);
        setRunning(false);
      } else if (message.type === 'done') {
        if(message.timedOut)setPyStatus('idle');
        setRunning(false);
        setOutput((o) => [
          ...o.slice(-499),
          { kind: 'sys', text: `Exécution terminée en ${message.durationMs ?? 0} ms${message.timedOut ? ' (limite de temps atteinte)' : ''}.` },
        ]);
      } else if (message.type === 'input-request') {
        setInputRequested(true);
      }
    });
    return () => {
      unsubscribe();
      runner.current.dispose();
    };
  }, []);

  useEffect(() => {
    outputRef.current?.scrollTo({ top: outputRef.current.scrollHeight });
  }, [output]);

  const project = projects.find((p) => p.id === activeProjectId) ?? null;
  const file = project?.files.find((f) => f.id === activeFileId) ?? project?.files[0] ?? null;
  const webProject = useMemo(() => {
    if (!project) return null;
    const htmlFile = project.files.find((f) => f.lang === 'html');
    if (!htmlFile) return null;
    let content = htmlFile.content;
    for (const other of project.files) {
      if (other.lang === 'css') content = content.replace(/<link[^>]*href=["']style\.css["'][^>]*>/i, `<style>${other.content}</style>`);
      if (other.lang === 'javascript') content = content.replace(/<script[^>]*src=["']app\.js["'][^>]*>\s*<\/script>/i, `<script>${other.content}<\/script>`);
    }
    return content;
  }, [project]);

  function persistProject(updated: CodeProject) {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    void getDB().codeProjects.put({ ...updated, updatedAt: Date.now() });
  }

  function updateFileContent(content: string) {
    if (!project || !file) return;
    const files = project.files.map((f) => (f.id === file.id ? { ...f, content } : f));
    const updated={...project,files,updatedAt:Date.now()};
    setProjects(prev=>prev.map(p=>p.id===updated.id?updated:p));
    const rows=store.state.studentOS?.tables.codeProjects||[],index=rows.findIndex(p=>p.id===updated.id);
    if(index>=0){rows[index]=updated;store.save();}
  }

  function ensurePythonRuntime() {
    if (pyStatus === 'ready' || pyStatus === 'loading') return;
    setPyStatus('loading');
    runner.current.init();
  }

  function runCode() {
    if (!file) return;
    if (file.lang !== 'python') {
      if (file.lang === 'html') {
        setPreviewKey((k) => k + 1);
        notify('Prévisualisation mise à jour', { description: 'Rendu isolé dans une iframe sandboxée.', tone: 'success' });
        return;
      }
      notify('Exécution non applicable', { description: 'Sélectionnez un fichier Python ou ouvrez l’onglet de prévisualisation HTML.', tone: 'info' });
      return;
    }
    setOutput([]);
    if(pyStatus!=='ready'){ensurePythonRuntime();notify('Préparation de Python', {description:'Relance l’exécution quand Python est prêt.'});return;}
    setRunning(true);
    const extraFiles = file.lang === 'python' ? [{ name: 'notes.csv', content: NOTES_CSV }] : [];
    runner.current.run(file.content, extraFiles, 6000,stdinValue?stdinValue.split('\n'):[]);
  }

  function stopCode() {
    runner.current.stop();
    setRunning(false);
    setOutput((o) => [...o.slice(-499), { kind: 'err', text: 'Exécution interrompue (worker terminé).' }]);
  }

  async function checkExercise() {
    if(checking)return;
    if(pyStatus!=='ready'){ensurePythonRuntime();notify('Préparation de Python',{description:'Relance la vérification quand Python est prêt.'});return;}
    const attemptStarted=Date.now();
    setChecking(true);
    setExerciseResult(null);
    setOutput([]);
    ensurePythonRuntime();
    const logs: string[] = [];
    const off = runner.current.onMessage((message: PyMessage) => {
      if (message.type === 'stdout') logs.push(message.text ?? '');
      if (message.type === 'stderr') logs.push(`[stderr] ${message.text}`);
      if (message.type === 'error') logs.push(`[erreur] ${message.message}`);
      if (message.type === 'done' || message.type === 'error') {
        const passed = message.type==='done'&&message.ok===true&&logs.some(l=>l.trim()==='TESTS_OK');
        setExerciseResult({ passed, log: logs.join('\n') });
        setChecking(false);
        void recordAttempt({
          exercise: {
            id: `code_${exercise.id}`,
            conceptId: exercise.conceptId,
            subjectId: 'snt',
            chapterId: 'ch_snt_1',
            title: `Python — ${exercise.title}`,
            prompt: exercise.statement,
            answer: 'TESTS_OK',
            solution: [exercise.solution],
            difficulty: exercise.difficulty,
          },
          given: passed ? 'TESTS_OK' : logs.join('\n').slice(0, 300),
          source: 'code',
          durationMs: Date.now()-attemptStarted,
        });
        void addTimelineEvent({
          module: 'code',
          kind: 'exercice-python',
          title: `Exercice Python — ${exercise.title}`,
          detail: passed ? 'Tests réussis' : 'Tests échoués',
          subjectId: 'snt',
          conceptIds: [exercise.conceptId],
        });
        notify(passed ? 'Tests réussis' : 'Tests échoués', {
          description: passed ? 'Les assertions Python ont toutes été validées.' : 'Consultez la sortie pour identifier l’erreur.',
          tone: passed ? 'success' : 'error',
        });
        off();
      }
    });
    const tests = exercise.id === 'code_csv'
      ? `${exercise.tests}`
      : exercise.tests;
    const code = `${exerciseCode}\n\n# ---- tests automatiques STUDYX ----\n${tests}`;
    runner.current.run(code, [{ name: 'notes.csv', content: NOTES_CSV }], 8000);
  }

  function addFile(form: { name: string; lang: CodeLang }) {
    if (!project || !form.name.trim()) return;
    const newFile: CodeFile = { id: uid('cf'), name: form.name.trim(), lang: form.lang, content: '' };
    persistProject({ ...project, files: [...project.files, newFile], activeFileId: newFile.id });
    setActiveFileId(newFile.id);
    setNewFileOpen(false);
  }

  async function createProject(form: { name: string }) {
    const newProject: CodeProject = {
      id: uid('cp'),
      name: form.name.trim() || 'Nouveau projet',
      files: [{ id: uid('cf'), name: 'main.py', lang: 'python', content: '# Nouveau projet\nprint("Bonjour")\n' }],
      activeFileId: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    newProject.activeFileId = newProject.files[0].id;
    await getDB().codeProjects.put(newProject);
    setProjects((prev) => [...prev, newProject]);
    setActiveProjectId(newProject.id);
    setActiveFileId(newProject.activeFileId);
    notify('Projet créé', { tone: 'success' });
  }

  async function deleteProject() {
    if (!project) return;
    const ok = await confirm({
      title: `Supprimer « ${project.name} » ?`,
      description: 'Tous les fichiers de ce projet seront supprimés de cet appareil.',
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    await getDB().codeProjects.delete(project.id);
    const remaining = projects.filter((p) => p.id !== project.id);
    setProjects(remaining);
    setActiveProjectId(remaining[0]?.id ?? '');
    setActiveFileId(remaining[0]?.files[0]?.id ?? '');
    notify('Projet supprimé', { tone: 'success' });
  }

  async function importProject(file: File) {
    try {
      const data = JSON.parse(await file.text()) as { name?: string; files?: CodeFile[] };
      if (!Array.isArray(data.files) || !data.files.length) throw new Error('Aucun fichier dans ce JSON.');
      const newProject: CodeProject = {
        id: uid('cp'),
        name: data.name ?? file.name.replace(/\.json$/, ''),
        files: data.files.map((f) => ({ id: uid('cf'), name: String(f.name ?? 'fichier'), lang: (f.lang ?? 'python') as CodeLang, content: String(f.content ?? '') })),
        activeFileId: null,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      newProject.activeFileId = newProject.files[0].id;
      await getDB().codeProjects.put(newProject);
      setProjects((prev) => [...prev, newProject]);
      setActiveProjectId(newProject.id);
      setActiveFileId(newProject.activeFileId);
      notify('Projet importé', { tone: 'success' });
    } catch (err) {
      notify('Import impossible', { description: (err as Error).message, tone: 'error' });
    }
  }

  const extensions = useMemo(() => {
    if (!file) return [];
    return [EXTENSIONS[file.lang](), EditorView.lineWrapping];
  }, [file]);

  return (
    <div>
      <PageHeader
        eyebrow="Module 12"
        title="STUDYX Code"
        description="Écris des programmes Python et crée tes pages web. Tes projets restent sur cet appareil. Python demande un premier téléchargement gratuit, à ton initiative."
        actions={<Badge tone="primary" icon={<Terminal size={11} />}>Programmer · explorer · vérifier</Badge>}
      />

      <div className="mb-3">
        <Tabs
          value={tab}
          onChange={(next) => {
            const p = new URLSearchParams(params);
            p.set('tab', next);
            setParams(p, { replace: true });
          }}
          tabs={[
            { id: 'editeur', label: 'Éditeur', icon: <FileCode2 size={13} /> },
            { id: 'exercices', label: 'Exercices SNT', icon: <Check size={13} />, badge: CODE_EXERCISES.length },
            { id: 'projets', label: 'Projets', icon: <FolderOpen size={13} /> },
          ]}
        />
      </div>

      {tab === 'editeur' && (
        <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
          <Card padding="sm">
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              <Select value={activeProjectId} onChange={(e) => { setActiveProjectId(e.target.value); const p = projects.find((x) => x.id === e.target.value); setActiveFileId(p?.files[0]?.id ?? ''); }} className="w-auto max-w-[180px]" aria-label="Projet">
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
              <Select value={activeFileId} onChange={(e) => setActiveFileId(e.target.value)} className="w-auto max-w-[160px]" aria-label="Fichier">
                {project?.files.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </Select>
              <Button size="sm" variant="ghost" icon={<Plus size={13} />} onClick={() => setNewFileOpen(true)}>Fichier</Button>
              <Button
                size="sm"
                variant="ghost"
                icon={<Download size={13} />}
                onClick={() => {
                  if (!project) return;
                  writeFileDownload(JSON.stringify({ name: project.name, files: project.files }, null, 2), `${project.name.replace(/\s+/g, '-').toLowerCase()}.json`);
                }}
                aria-label="Exporter le projet"
              />
              <Button size="sm" variant="ghost" icon={<Upload size={13} />} onClick={() => document.getElementById('code-import')?.click()} aria-label="Importer un projet" />
              <input id="code-import" type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importProject(f); e.target.value = ''; }} />
              <Button size="sm" variant="ghost" icon={<Trash2 size={13} />} onClick={deleteProject} className="ml-auto" aria-label="Supprimer le projet" />
            </div>

            {file ? (
              <div className="overflow-hidden rounded-[11px] border border-line">
                <CodeMirror
                  value={file.content}
                  height="380px"
                  theme={document.documentElement.dataset.theme==='apple-dark'?'dark':'light'}
                  extensions={extensions}
                  onChange={updateFileContent}
                  basicSetup={{ lineNumbers: true, foldGutter: false, highlightActiveLine: true, autocompletion: true }}
                />
              </div>
            ) : (
              <EmptyState title="Aucun fichier" description="Créez un fichier pour commencer à écrire du code." />
            )}

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Button size="sm" variant="primary" icon={<Play size={13} />} onClick={runCode} disabled={!file || running || (file?.lang==='python'&&pyStatus==='loading')}>
                Exécuter
              </Button>
              <Button size="sm" variant="danger" icon={<Square size={12} />} onClick={stopCode} disabled={!running}>Arrêter</Button>
              <Button size="sm" variant="outline" icon={<Save size={13} />} onClick={() => { if (project) { persistProject(project); notify('Projet sauvegardé', { tone: 'success' }); } }}>Sauvegarder</Button>
              <Button size="sm" variant="outline" icon={<Eye size={13} />} onClick={() => setPreviewKey((k) => k + 1)} disabled={!webProject}>Aperçu web</Button>
              <span className="ml-auto text-[10.5px] text-ink-3">
                {pyStatus === 'idle' && 'Python : non chargé (téléchargement au premier lancement)'}
                {pyStatus === 'loading' && 'Python : téléchargement du runtime…'}
                {pyStatus === 'ready' && 'Python : prêt (Web Worker isolé)'}
                {pyStatus === 'error' && 'Python : indisponible hors ligne au premier lancement'}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {SNIPPETS.filter((s) => s.lang === (file?.lang ?? 'python')).map((snippet) => (
                <button
                  key={snippet.label}
                  onClick={() => updateFileContent(`${file?.content ?? ''}\n${snippet.code}`)}
                  className="chip hover:bg-surface-3"
                >
                  + {snippet.label}
                </button>
              ))}
            </div>
          </Card>

          <div className="space-y-3">
            <Card padding="sm">
              <SectionHeader title="Console" description="Sortie standard, erreurs et messages système." icon={<Terminal size={15} />} />
              <div ref={outputRef} className="h-[220px] overflow-y-auto rounded-[10px] border border-line bg-[#0f141b] p-2.5 font-mono text-[11.5px] leading-relaxed">
                {output.length ? (
                  output.map((line, i) => (
                    <p
                      key={i}
                      className={
                        line.kind === 'err' ? 'whitespace-pre-wrap text-[#f2a1a1]' : line.kind === 'sys' ? 'whitespace-pre-wrap text-[#8fa6c0]' : 'whitespace-pre-wrap text-[#d7e3f0]'
                      }
                    >
                      {line.kind === 'err' ? '✗ ' : line.kind === 'sys' ? '· ' : ''}{line.text}
                    </p>
                  ))
                ) : (
                  <p className="text-[#8fa6c0]">Console vide. Exécutez du Python ou des tests pour afficher une sortie.</p>
                )}
              </div>
              <label className="mt-2 block text-[12px] text-ink-2">Entrées Python — une valeur par ligne, préparées avant l’exécution<textarea className="input mt-1" rows={2} value={stdinValue} onChange={e=>setStdinValue(e.target.value)} placeholder="Valeurs pour les appels input()"/></label>
              <p className="mt-1 text-[10.5px] leading-relaxed text-ink-3">
                Le code s’exécute dans un Web Worker avec un système de fichiers virtuel en mémoire. Aucun accès
                aux fichiers de l’appareil, aux identifiants ou au terminal système. Limite : 6 s d’exécution.
              </p>
            </Card>

            {webProject && (
              <Card padding="sm">
                <SectionHeader title="Prévisualisation HTML / CSS / JS" description="Iframe sandboxée : scripts autorisés, aucune origine partagée." icon={<Eye size={15} />} />
                <iframe
                  key={previewKey}
                  title="Prévisualisation web isolée"
                  srcDoc={webProject}
                  sandbox="allow-scripts"
                  className="h-[220px] w-full rounded-[10px] border border-line bg-white"
                />
                <div className="mt-1 flex gap-1.5">
                  <Button size="sm" variant="ghost" icon={<RotateCcw size={12} />} onClick={() => setPreviewKey((k) => k + 1)}>Recharger</Button>
                  <Button size="sm" variant="ghost" icon={<Wrench size={12} />} onClick={() => notify('Astuce', { description: 'Le fichier HTML doit référencer "style.css" et "app.js" pour être assemblé automatiquement.', tone: 'info' })}>Aide</Button>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      {tab === 'exercices' && (
        <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
          <Card padding="sm">
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              <Select value={exercise.id} onChange={(e) => setExercise(CODE_EXERCISES.find((x) => x.id === e.target.value) ?? CODE_EXERCISES[0])} className="w-auto max-w-[240px]" aria-label="Exercice">
                {CODE_EXERCISES.map((ex) => <option key={ex.id} value={ex.id}>{ex.title}</option>)}
              </Select>
              <Badge tone="primary">{exercise.chapter}</Badge>
              <Badge>difficulté {exercise.difficulty}/5</Badge>
            </div>
            <p className="mb-2 rounded-[10px] bg-surface-2 px-3 py-2 text-[12.5px] leading-relaxed">{exercise.statement}</p>
            <div className="overflow-hidden rounded-[11px] border border-line">
              <CodeMirror
                value={exerciseCode}
                height="300px"
                theme={document.documentElement.dataset.theme==='apple-dark'?'dark':'light'}
                extensions={[python(), EditorView.lineWrapping]}
                onChange={setExerciseCode}
                basicSetup={{ lineNumbers: true, autocompletion: true }}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Button size="sm" variant="primary" icon={<Check size={13} />} onClick={checkExercise} loading={checking||pyStatus==='loading'} disabled={checking||pyStatus==='loading'}>{pyStatus==='loading'?'Préparation de Python…':'Lancer les tests'}</Button>
              <Button size="sm" variant="ghost" icon={<RotateCcw size={13} />} onClick={() => { setExerciseCode(exercise.starter); setExerciseResult(null); }}>Réinitialiser</Button>
              <Button size="sm" variant="ghost" icon={<Lightbulb size={13} />} onClick={() => setHintLevel((h) => Math.min(h + 1, exercise.hints.length))} disabled={hintLevel >= exercise.hints.length}>
                Indice {hintLevel}/{exercise.hints.length}
              </Button>
            </div>
            {hintLevel > 0 && (
              <ul className="mt-1.5 space-y-1">
                {exercise.hints.slice(0, hintLevel).map((hint) => (
                  <li key={hint} className="rounded-lg border border-warn/25 bg-warn-soft px-2 py-1 text-[11.5px] text-warn">{hint}</li>
                ))}
              </ul>
            )}
            {exerciseResult && (
              <div className={`mt-2 rounded-[10px] px-3 py-2 ${exerciseResult.passed ? 'bg-ok-soft' : 'bg-danger-soft'}`}>
                <p className={`text-[12.5px] font-medium ${exerciseResult.passed ? 'text-ok' : 'text-danger'}`}>
                  {exerciseResult.passed ? 'Tous les tests passent' : 'Tests échoués'}
                </p>
                <pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-ink-2">{exerciseResult.log || 'Aucune sortie.'}</pre>
              </div>
            )}
          </Card>
          <div className="space-y-3">
            <Card padding="md">
              <SectionHeader title="Correction et explication" description="La solution de référence reste accessible après tentative." />
              <details className="rounded-[10px] border border-line px-2.5 py-2">
                <summary className="cursor-pointer text-[12px] font-medium">Voir la solution</summary>
                <pre className="mt-1 overflow-x-auto whitespace-pre-wrap font-mono text-[11.5px] text-ink-2">{exercise.solution}</pre>
              </details>
              <p className="mt-2 text-[11px] leading-relaxed text-ink-3">
                Les tests sont de véritables assertions Python exécutées dans le worker. Un simple copier-coller
                de texte ne suffit pas : il faut que le programme produise le résultat attendu.
              </p>
            </Card>
            <Card padding="md">
              <SectionHeader title="Progression SNT" description="Reliée à Mastery et Mistakes." />
              <ul className="space-y-0.5 text-[11.5px] text-ink-2">
                {CODE_EXERCISES.map((ex) => (
                  <li key={ex.id} className="flex items-center gap-1.5">
                    <span className={ex.id === exercise.id ? 'text-primary' : 'text-ink-3'}>•</span>
                    <span className="truncate">{ex.title}</span>
                    <Badge className="ml-auto">{ex.chapter}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}

      {tab === 'projets' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <Card key={p.id} padding="md" hover>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold">{p.name}</p>
                  <p className="text-[11px] text-ink-3">{p.files.length} fichier(s) · modifié {new Date(p.updatedAt).toLocaleDateString('fr-FR')}</p>
                </div>
                <Badge tone="primary">{p.files[0]?.lang ?? 'python'}</Badge>
              </div>
              <ul className="mt-1.5 space-y-0.5">
                {p.files.map((f) => (
                  <li key={f.id} className="flex items-center gap-1.5 text-[11.5px] text-ink-2">
                    <FileCode2 size={11} className="text-ink-3" /> {f.name}
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex gap-1.5">
                <Button size="sm" variant="outline" onClick={() => { setActiveProjectId(p.id); setActiveFileId(p.files[0]?.id ?? ''); const q = new URLSearchParams(params); q.set('tab', 'editeur'); setParams(q, { replace: true }); }}>Ouvrir</Button>
                <Button size="sm" variant="ghost" icon={<Download size={12} />} onClick={() => writeFileDownload(JSON.stringify({ name: p.name, files: p.files }, null, 2), `${p.name}.json`)} aria-label="Exporter" />
              </div>
            </Card>
          ))}
          <Card padding="md" className="flex flex-col items-center justify-center gap-2 border-dashed">
            <p className="text-[12.5px] font-medium">Nouveau projet</p>
            <Input
              placeholder="Nom du projet…"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  void createProject({ name: (e.target as HTMLInputElement).value });
                  (e.target as HTMLInputElement).value = '';
                }
              }}
              aria-label="Nom du nouveau projet"
            />
            <p className="text-[10.5px] text-ink-3">Entrée pour créer. Un fichier main.py est ajouté.</p>
          </Card>
        </div>
      )}

      <Modal
        open={newFileOpen}
        onClose={() => setNewFileOpen(false)}
        title="Nouveau fichier"
        description="Le fichier est ajouté au projet actif."
        footer={<Button variant="outline" onClick={() => setNewFileOpen(false)}>Fermer</Button>}
      >
        <div className="space-y-2">
          <Field label="Nom"><Input id="new-file-name" placeholder="exercice.py" /></Field>
          <Field label="Langage">
            <Select id="new-file-lang" defaultValue="python">
              <option value="python">Python</option>
              <option value="html">HTML</option>
              <option value="css">CSS</option>
              <option value="javascript">JavaScript</option>
            </Select>
          </Field>
          <Button
            variant="primary"
            onClick={() => {
              const name = (document.getElementById('new-file-name') as HTMLInputElement | null)?.value ?? '';
              const lang = ((document.getElementById('new-file-lang') as HTMLSelectElement | null)?.value ?? 'python') as CodeLang;
              addFile({ name: name || `fichier.${LANG_EXT[lang]}`, lang });
            }}
          >
            Créer le fichier
          </Button>
        </div>
      </Modal>
    </div>
  );
}
