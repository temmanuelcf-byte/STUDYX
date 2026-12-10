import {
  Archive, CalendarDays, Check, FolderKanban, GanttChartSquare, LayoutList, Plus, Search, StickyNote, Trash2, Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams,useSearchParams } from 'react-router-dom';
import { useLiveQuery } from '../../shared/hooks/useLiveQuery';
import { getDB } from '../../core/database/db';
import { DAY_MS, formatDate, formatMinutes, relativeDay, uid } from '../../core/ids';
import type { Priority, Project, ProjectTask, ProjectTemplateId, Subject } from '../../core/types';
import { PROJECT_TEMPLATES, getTemplate } from './templates';
import { Badge } from '../../shared/components/Badge';
import {
  Button, Card, EmptyState, Field, Input, Modal, PageHeader, ProgressBar, SectionHeader, Select, Stat, Tabs, Textarea, useConfirm,
} from '../../shared/components/ui';
import { notify } from '../../core/store';
import { emit } from '../../core/events';
import { addTimelineEvent } from '../../core/database/timelineService';
import { writeFileDownload } from '../../shared/utils/download';

type View = 'kanban' | 'liste' | 'calendrier' | 'chronologie';

function progress(project: Project): number {
  if (!project.tasks.length) return 0;
  return Math.round((project.tasks.filter((t) => t.done).length / project.tasks.length) * 100);
}

export function ProjectsPage() {
  const { id } = useParams();
  const [params,setParams]=useSearchParams();
  const navigate = useNavigate();
  const [view, setView] = useState<View>('kanban');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [detail, setDetail] = useState<Project | null>(null);
  const { confirm } = useConfirm();

  const { data: projects } = useLiveQuery<Project[]>(() => getDB().projects.orderBy('updatedAt').reverse().toArray());
  const { data: subjects } = useLiveQuery<Subject[]>(() => getDB().subjects.orderBy('order').toArray());

  useEffect(() => {
    if (id) {
      const found = projects.find((p) => p.id === id);
      if (found) setDetail(found);
    }
  }, [id, projects]);

  useEffect(() => {
    if (!id && detail) setDetail(null);
  }, [id, detail]);

  useEffect(()=>{if(params.get('action')==='nouveau'){setCreateOpen(true);params.delete('action');setParams(params,{replace:true});}},[params,setParams]);
  const subjectById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const filtered = projects.filter((p) => {
    if (!showArchived && p.archived) return false;
    if (showArchived && !p.archived) return false;
    if (!search.trim()) return true;
    return `${p.title} ${p.description}`.toLowerCase().includes(search.toLowerCase());
  });

  const active = projects.filter((p) => !p.archived);
  const overdue = active.filter((p) => p.dueAt && p.dueAt < Date.now() && progress(p) < 100);
  const tasksOpen = active.flatMap((p) => p.tasks.filter((t) => !t.done));
  const nextDue = active.filter((p) => p.dueAt).sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0))[0];

  async function createProject(form: {
    title: string; description: string; template: ProjectTemplateId; subjectId: string; days: number; participants: string;
  }) {
    if (!form.title.trim()) {
      notify('Titre requis', { tone: 'error' });
      return;
    }
    const template = getTemplate(form.template);
    const now = Date.now();
    const projectId = uid('pr');
    const tasks: ProjectTask[] = template.tasks.map((task, index) => ({
      id: uid('tk'),
      title: task.title,
      done: false,
      due: now + task.offsetDays * DAY_MS,
      priority: task.priority,
      order: index,
      assignee: null,
      notes: '',
    }));
    const project: Project = {
      id: projectId,
      title: form.title.trim(),
      template: form.template,
      description: form.description.trim() || template.description,
      subjectId: form.subjectId || null,
      conceptIds: [],
      tasks,
      notes: template.suggestions.map((s) => `• ${s}`).join('\n'),
      documents: [],
      participants: form.participants.split(',').map((p) => p.trim()).filter(Boolean),
      startAt: now,
      dueAt: now + form.days * DAY_MS,
      priority: 'normale',
      archived: false,
      createdAt: now,
      updatedAt: now,
    };
    await getDB().projects.put(project);
    emit('project:created', { projectId, title: project.title });
    await addTimelineEvent({ module: 'projects', kind: 'projet', title: `Projet créé : ${project.title}`, detail: `${tasks.length} tâche(s)`, subjectId: project.subjectId });
    setCreateOpen(false);
    notify('Projet créé', { description: `${tasks.length} tâches issues du modèle « ${template.name} ».`, tone: 'success' });
    setDetail(project);
    navigate(`/projects/${projectId}`);
  }

  async function saveProject(project: Project) {
    await getDB().projects.put({ ...project, updatedAt: Date.now() });
    emit('project:updated', { projectId: project.id });
  }

  async function toggleTask(project: Project, taskId: string) {
    const tasks = project.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t));
    const updated = { ...project, tasks, updatedAt: Date.now() };
    await saveProject(updated);
    if (detail?.id === project.id) setDetail(updated);
  }

  async function addTask(project: Project, title: string) {
    if (!title.trim()) return;
    const tasks = [
      ...project.tasks,
      { id: uid('tk'), title: title.trim(), done: false, due: project.dueAt, priority: 'normale' as Priority, order: project.tasks.length, assignee: null, notes: '' },
    ];
    const updated = { ...project, tasks, updatedAt: Date.now() };
    await saveProject(updated);
    if (detail?.id === project.id) setDetail(updated);
  }

  async function setTaskStatus(project: Project, taskId: string, done: boolean) {
    const tasks = project.tasks.map((t) => (t.id === taskId ? { ...t, done } : t));
    await saveProject({ ...project, tasks, updatedAt: Date.now() });
  }

  async function archive(project: Project) {
    const ok = await confirm({
      title: project.archived ? 'Désarchiver ce projet ?' : 'Archiver ce projet ?',
      description: project.archived
        ? 'Le projet réapparaîtra dans la liste active.'
        : 'Le projet reste consultable mais quitte la liste active et le briefing.',
      confirmLabel: project.archived ? 'Désarchiver' : 'Archiver',
    });
    if (!ok) return;
    await saveProject({ ...project, archived: !project.archived });
    notify(project.archived ? 'Projet désarchivé' : 'Projet archivé', { tone: 'success' });
  }

  async function remove(project: Project) {
    const ok = await confirm({
      title: 'Supprimer définitivement ce projet ?',
      description: 'Tâches, notes et documents associés seront supprimés de cet appareil.',
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    await getDB().projects.delete(project.id);
    setDetail(null);
    navigate('/projects');
    notify('Projet supprimé', { tone: 'success' });
  }

  function exportProjects() {
    const payload = {
      format: 'studyx-projects',
      exportedAt: new Date().toISOString(),
      projects: filtered,
    };
    writeFileDownload(JSON.stringify(payload, null, 2), 'studyx-projets.json');
    notify('Projets exportés', { tone: 'success' });
  }

  const columns: Array<{ id: string; label: string; filter: (t: ProjectTask) => boolean }> = [
    { id: 'todo', label: 'À faire', filter: (t) => !t.done },
    { id: 'doing', label: 'En cours', filter: (t) => !t.done && t.due !== null && t.due < Date.now() + 2 * DAY_MS },
    { id: 'done', label: 'Terminé', filter: (t) => t.done },
  ];

  if (detail) {
    const pct = progress(detail);
    return (
      <div>
        <PageHeader
          eyebrow={`Projet · ${getTemplate(detail.template).name}`}
          title={detail.title}
          description={detail.description}
          actions={
            <>
              <Button variant="outline" icon={<Archive size={14} />} onClick={() => archive(detail)}>{detail.archived ? 'Désarchiver' : 'Archiver'}</Button>
              <Button variant="ghost" icon={<Trash2 size={14} />} onClick={() => remove(detail)}>Supprimer</Button>
              <Button variant="primary" onClick={() => navigate('/projects')}>Retour aux projets</Button>
            </>
          }
        />

        <div className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Stat label="Avancement" value={`${pct} %`} tone={pct === 100 ? 'ok' : 'primary'} hint="Calculé depuis les tâches" />
          <Stat label="Tâches ouvertes" value={detail.tasks.filter((t) => !t.done).length} hint={`${detail.tasks.length} au total`} />
          <Stat label="Échéance" value={detail.dueAt ? relativeDay(detail.dueAt) : '—'} hint={detail.dueAt ? formatDate(detail.dueAt) : 'Non définie'} tone={detail.dueAt && detail.dueAt < Date.now() && pct < 100 ? 'danger' : 'default'} />
          <Stat label="Participants" value={detail.participants.length || '—'} hint={detail.participants.length ? 'Attribution locale' : 'Projet individuel'} />
        </div>

        <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
          <Card padding="md">
            <SectionHeader title="Tâches" description="Cochez pour faire avancer le projet." icon={<Check size={15} />} />
            <div className="mb-2.5">
              <ProgressBar value={pct} tone={pct === 100 ? 'ok' : 'primary'} label="Avancement du projet" />
            </div>
            <ul className="space-y-1">
              {detail.tasks
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((task) => (
                  <li key={task.id} className="flex items-center gap-2 rounded-[10px] border border-line px-2.5 py-1.5">
                    <button
                      onClick={() => toggleTask(detail, task.id)}
                      className={`grid h-4 w-4 shrink-0 place-items-center rounded-[4px] border ${task.done ? 'border-ok bg-ok-soft' : 'border-line-strong'}`}
                      aria-label={task.done ? 'Marquer non terminée' : 'Marquer terminée'}
                    >
                      {task.done && <Check size={10} className="text-ok" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-[12.5px] ${task.done ? 'text-ink-3 line-through' : ''}`}>{task.title}</p>
                      <p className="text-[10.5px] text-ink-3">
                        {task.due ? relativeDay(task.due) : 'sans échéance'}
                        {task.assignee ? ` · ${task.assignee}` : ''}
                      </p>
                    </div>
                    <Badge tone={task.priority === 'haute' ? 'danger' : task.priority === 'basse' ? 'default' : 'warn'}>{task.priority}</Badge>
                    {detail.participants.length > 0 && (
                      <Select
                        value={task.assignee ?? ''}
                        onChange={async (e) => {
                          const tasks = detail.tasks.map((t) => (t.id === task.id ? { ...t, assignee: e.target.value || null } : t));
                          const updated = { ...detail, tasks, updatedAt: Date.now() };
                          await saveProject(updated);
                          setDetail(updated);
                        }}
                        className="w-auto text-[11px]"
                        aria-label="Assigner la tâche"
                      >
                        <option value="">non assignée</option>
                        {detail.participants.map((p) => <option key={p} value={p}>{p}</option>)}
                      </Select>
                    )}
                    <button
                      onClick={async () => {
                        const ok = await confirm({ title: 'Supprimer cette tâche ?', description: 'L’avancement sera recalculé.', confirmLabel: 'Supprimer', danger: true });
                        if (!ok) return;
                        const tasks = detail.tasks.filter((t) => t.id !== task.id).map((t, i) => ({ ...t, order: i }));
                        const updated = { ...detail, tasks, updatedAt: Date.now() };
                        await saveProject(updated);
                        setDetail(updated);
                      }}
                      className="text-ink-3 hover:text-danger"
                      aria-label="Supprimer la tâche"
                    >
                      <Trash2 size={12} />
                    </button>
                  </li>
                ))}
            </ul>
            <QuickAdd onSubmit={(title) => addTask(detail, title)} />
          </Card>

          <div className="space-y-3">
            <Card padding="md">
              <SectionHeader title="Notes" icon={<StickyNote size={15} />} />
              <Textarea
                rows={6}
                value={detail.notes}
                onChange={(e) => setDetail({ ...detail, notes: e.target.value })}
                onBlur={() => saveProject(detail)}
                placeholder="Notes de travail, idées, consignes…"
              />
              <p className="mt-1 text-[10.5px] text-ink-3">Sauvegarde automatique à la sortie du champ.</p>
            </Card>

            <Card padding="md">
              <SectionHeader title="Participants" description="Attribution locale — aucune collaboration temps réel." icon={<Users size={15} />} />
              <div className="flex flex-wrap gap-1">
                {detail.participants.length ? detail.participants.map((p) => <Badge key={p} tone="primary">{p}</Badge>) : <p className="text-[12px] text-ink-3">Aucun participant.</p>}
              </div>
              <div className="mt-2 flex gap-1.5">
                <Input
                  placeholder="Ajouter un nom…"
                  onKeyDown={async (e) => {
                    if (e.key !== 'Enter') return;
                    const value = (e.target as HTMLInputElement).value.trim();
                    if (!value || detail.participants.includes(value)) return;
                    const updated = { ...detail, participants: [...detail.participants, value], updatedAt: Date.now() };
                    await saveProject(updated);
                    setDetail(updated);
                    (e.target as HTMLInputElement).value = '';
                  }}
                  aria-label="Ajouter un participant"
                />
              </div>
            </Card>

            <Card padding="md">
              <SectionHeader title="Documents associés" />
              {detail.documents.length ? (
                <ul className="space-y-1">
                  {detail.documents.map((doc) => (
                    <li key={doc.id} className="flex items-center gap-2 text-[12px]">
                      <span className="min-w-0 flex-1 truncate">{doc.name}</span>
                      <Badge>{doc.kind}</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12px] text-ink-3">Aucun document.</p>
              )}
              <div className="mt-2 flex gap-1.5">
                <Input
                  placeholder="Nom du document ou lien…"
                  onKeyDown={async (e) => {
                    if (e.key !== 'Enter') return;
                    const value = (e.target as HTMLInputElement).value.trim();
                    if (!value) return;
                    const updated: Project = {
                      ...detail,
                      documents: [
                        ...detail.documents,
                        { id: uid('doc'), name: value, kind: /^https?:/.test(value) ? 'lien' : 'note', ref: value },
                      ],
                      updatedAt: Date.now(),
                    };
                    await saveProject(updated);
                    setDetail(updated);
                    (e.target as HTMLInputElement).value = '';
                  }}
                  aria-label="Ajouter un document"
                />
              </div>
            </Card>

            <Card padding="md">
              <SectionHeader title="Repères" />
              <ul className="space-y-1 text-[12px] text-ink-2">
                <li>Début : {formatDate(detail.startAt)}</li>
                <li>Échéance : {detail.dueAt ? formatDate(detail.dueAt) : 'non définie'}</li>
                <li>Matière : {detail.subjectId ? subjectById.get(detail.subjectId)?.name : 'non rattachée'}</li>
                <li>Temps estimé restant : {formatMinutes(detail.tasks.filter((t) => !t.done).length * 20)}</li>
              </ul>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Module 06"
        title="STUDYX Projects"
        description="Projets scolaires structurés : exposés, dissertations, commentaires, présentations, projets scientifiques, travaux de groupe et carnets de lecture."
        actions={
          <>
            <Button variant="outline" onClick={exportProjects}>Exporter</Button>
            <Button variant="primary" icon={<Plus size={15} />} onClick={() => setCreateOpen(true)}>Nouveau projet</Button>
          </>
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Projets actifs" value={active.length} />
        <Stat label="Tâches ouvertes" value={tasksOpen.length} tone={tasksOpen.length ? 'warn' : 'ok'} />
        <Stat label="En retard" value={overdue.length} tone={overdue.length ? 'danger' : 'default'} />
        <Stat label="Prochaine échéance" value={nextDue?.dueAt ? relativeDay(nextDue.dueAt) : '—'} hint={nextDue?.title} />
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs
          value={view}
          onChange={setView}
          tabs={[
            { id: 'kanban', label: 'Kanban', icon: <FolderKanban size={13} /> },
            { id: 'liste', label: 'Liste', icon: <LayoutList size={13} /> },
            { id: 'calendrier', label: 'Calendrier', icon: <CalendarDays size={13} /> },
            { id: 'chronologie', label: 'Chronologie', icon: <GanttChartSquare size={13} /> },
          ]}
        />
        <div className="flex items-center gap-1.5">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <input className="input w-[160px] pl-7" placeholder="Rechercher…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Rechercher un projet" />
          </div>
          <Button variant="outline" size="sm" icon={<Archive size={13} />} onClick={() => setShowArchived((v) => !v)}>
            {showArchived ? 'Actifs' : 'Archives'}
          </Button>
        </div>
      </div>

      {view === 'kanban' && (
        <div className="grid gap-2.5 md:grid-cols-3">
          {columns.map((col) => {
            const cards = filtered.flatMap((project) =>
              project.tasks.filter(col.filter).map((task) => ({ project, task })),
            );
            return (
              <div key={col.id} className="rounded-[12px] border border-line bg-surface-2 p-2">
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <p className="text-[12px] font-semibold">{col.label}</p>
                  <Badge>{cards.length}</Badge>
                </div>
                <div className="space-y-1.5">
                  {cards.map(({ project, task }) => (
                    <div key={`${project.id}-${task.id}`} className="rounded-[10px] border border-line bg-surface px-2.5 py-2 shadow-sm">
                      <p className={`text-[12px] font-medium ${task.done ? 'text-ink-3 line-through' : ''}`}>{task.title}</p>
                      <p className="mt-0.5 truncate text-[10.5px] text-ink-3">{project.title}</p>
                      <div className="mt-1 flex items-center gap-1">
                        <Badge tone={task.priority === 'haute' ? 'danger' : task.priority === 'basse' ? 'default' : 'warn'}>{task.priority}</Badge>
                        {task.assignee && <Badge tone="primary">{task.assignee}</Badge>}
                        <button
                          onClick={() => toggleTask(project, task.id)}
                          className="ml-auto text-[10.5px] font-medium text-primary-ink hover:underline"
                        >
                          {task.done ? 'Rouvrir' : 'Terminer'}
                        </button>
                        <button onClick={() => setTaskStatus(project, task.id, !task.done)} className="hidden" aria-hidden />
                      </div>
                    </div>
                  ))}
                  {!cards.length && <p className="px-1 py-3 text-center text-[11px] text-ink-3">Vide</p>}
                </div>
                <button
                  onClick={() => setCreateOpen(true)}
                  className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-line-strong py-1.5 text-[11.5px] text-ink-3 hover:border-primary hover:text-primary-ink"
                >
                  <Plus size={12} /> Ajouter
                </button>
              </div>
            );
          })}
        </div>
      )}

      {view === 'liste' && (
        <Card padding="none">
          {filtered.length ? (
            <ul className="divide-y divide-line">
              {filtered.map((project) => (
                <li key={project.id} className="flex flex-wrap items-center gap-2 px-3 py-2.5">
                  <button className="min-w-0 flex-1 text-left" onClick={() => { setDetail(project); navigate(`/projects/${project.id}`); }}>
                    <p className="truncate text-[13px] font-medium">{project.title}</p>
                    <p className="truncate text-[11px] text-ink-3">
                      {getTemplate(project.template).name} · {project.tasks.filter((t) => !t.done).length} tâche(s) ouverte(s)
                      {project.dueAt ? ` · ${relativeDay(project.dueAt)}` : ''}
                    </p>
                  </button>
                  <div className="w-24"><ProgressBar value={progress(project)} height={4} /></div>
                  <span className="w-9 text-right text-[11px] tabular-nums text-ink-3">{progress(project)}%</span>
                  <Badge tone={project.archived ? 'default' : 'primary'}>{project.archived ? 'archivé' : 'actif'}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4"><EmptyState title="Aucun projet" description="Créez un projet à partir d’un modèle scolaire pour démarrer immédiatement." /></div>
          )}
        </Card>
      )}

      {view === 'calendrier' && (
        <Card padding="md">
          <SectionHeader title="Échéances des projets" description="Dates réelles issues de vos projets, aucun événement inventé." icon={<CalendarDays size={15} />} />
          <div className="space-y-1.5">
            {filtered
              .filter((p) => p.dueAt)
              .sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0))
              .map((project) => (
                <div key={project.id} className="flex items-center gap-2 rounded-[10px] border border-line px-2.5 py-1.5">
                  <span className="w-24 shrink-0 text-[11px] tabular-nums text-ink-3">{project.dueAt ? new Date(project.dueAt).toLocaleDateString('fr-FR') : '—'}</span>
                  <button className="min-w-0 flex-1 truncate text-left text-[12.5px] font-medium" onClick={() => { setDetail(project); navigate(`/projects/${project.id}`); }}>
                    {project.title}
                  </button>
                  <Badge tone={project.dueAt && project.dueAt < Date.now() && progress(project) < 100 ? 'danger' : 'primary'}>
                    {project.dueAt ? relativeDay(project.dueAt) : ''}
                  </Badge>
                </div>
              ))}
            {!filtered.some((p) => p.dueAt) && <p className="text-[12.5px] text-ink-3">Aucune échéance définie.</p>}
          </div>
        </Card>
      )}

      {view === 'chronologie' && (
        <Card padding="md">
          <SectionHeader title="Vue chronologique" description="Barres proportionnelles entre le début et l’échéance de chaque projet." />
          {filtered.map((project) => {
            const start = project.startAt;
            const end = project.dueAt ?? Date.now();
            const total = Math.max(end - start, DAY_MS);
            const elapsed = Math.min(Math.max(Date.now() - start, 0), total);
            return (
              <div key={project.id} className="mb-2">
                <div className="mb-0.5 flex items-center justify-between gap-2">
                  <span className="truncate text-[12px] font-medium">{project.title}</span>
                  <span className="shrink-0 text-[10.5px] text-ink-3">
                    {new Date(start).toLocaleDateString('fr-FR')} → {project.dueAt ? new Date(project.dueAt).toLocaleDateString('fr-FR') : '—'}
                  </span>
                </div>
                <div className="relative h-4 overflow-hidden rounded-full bg-surface-3">
                  <div className="absolute inset-y-0 left-0 rounded-full bg-primary/30" style={{ width: `${(elapsed / total) * 100}%` }} />
                  <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${progress(project)}%` }} />
                </div>
              </div>
            );
          })}
          {!filtered.length && <p className="text-[12.5px] text-ink-3">Aucun projet à afficher.</p>}
        </Card>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nouveau projet"
        description="Choisissez un modèle : les tâches et repères sont créés automatiquement."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Annuler</Button>
            <Button variant="primary" onClick={() => {
              const form = (document.getElementById('project-create-form') as HTMLFormElement | null);
              if (!form) return;
              const data = new FormData(form);
              return createProject({
                title: String(data.get('title') ?? ''),
                description: String(data.get('description') ?? ''),
                template: String(data.get('template') ?? 'libre') as ProjectTemplateId,
                subjectId: String(data.get('subjectId') ?? ''),
                days: Number(data.get('days') ?? 14),
                participants: String(data.get('participants') ?? ''),
              });
            }}>Créer le projet</Button>
          </>
        }
      >
        <form id="project-create-form" className="space-y-3" onSubmit={(e) => e.preventDefault()}>
          <Field label="Titre *">
            <Input name="title" placeholder="Ex. Exposé — les femmes dans la Révolution" />
          </Field>
          <Field label="Description">
            <Textarea name="description" rows={2} placeholder="Objectif du projet…" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Modèle">
              <Select name="template" defaultValue="expose-oral">
                {PROJECT_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </Field>
            <Field label="Matière">
              <Select name="subjectId" defaultValue="">
                <option value="">—</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Durée (jours)">
              <Input name="days" type="number" min={1} max={365} defaultValue={14} />
            </Field>
            <Field label="Participants (séparés par des virgules)" hint="Attribution locale uniquement.">
              <Input name="participants" placeholder="Moi, Lina, Sami" />
            </Field>
          </div>
          <div className="rounded-[10px] border border-line bg-surface-2 px-3 py-2">
            <p className="section-title mb-1">Modèles disponibles</p>
            <div className="grid gap-1 sm:grid-cols-2">
              {PROJECT_TEMPLATES.map((t) => (
                <p key={t.id} className="text-[11.5px] text-ink-2">
                  <strong className="font-medium">{t.name}</strong> — {t.description}
                </p>
              ))}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function QuickAdd({ onSubmit }: { onSubmit: (title: string) => void | Promise<void> }) {
  const [value, setValue] = useState('');
  return (
    <div className="mt-2 flex gap-1.5">
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Nouvelle tâche…"
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            void onSubmit(value);
            setValue('');
          }
        }}
        aria-label="Nouvelle tâche"
      />
      <Button
        size="sm"
        variant="soft"
        icon={<Plus size={13} />}
        onClick={() => { void onSubmit(value); setValue(''); }}
        aria-label="Ajouter la tâche"
      />
    </div>
  );
}
