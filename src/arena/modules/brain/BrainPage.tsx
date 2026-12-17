import { mapsOfLesson } from '../../../legacy/data/index.js';
import '@xyflow/react/dist/style.css';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import {
  Download,
  Filter,
  GitBranch,
  Layers,
  Link2,
  Network,
  Plus,
  Route,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from '../../shared/hooks/useLiveQuery';
import { getDB } from '../../core/database/db';
import { uid } from '../../core/ids';
import type { Concept, ConceptLink, Exercise, Subject } from '../../core/types';
import { buildLearningPath, buildRecommendations, detectGaps } from '../../intelligence';
import { MasteryBadge } from '../../shared/components/Badge';
import { Badge } from '../../shared/components/Badge';
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  SectionHeader,
  Select,
  Spinner,
  Textarea,
  useConfirm,
} from '../../shared/components/ui';
import { notify } from '../../core/store';
import { emit } from '../../core/events';
import { addTimelineEvent } from '../../core/database/timelineService';
import { writeFileDownload } from '../../shared/utils/download';

interface ConceptNodeData extends Record<string, unknown> {
  label: string;
  score: number | null;
  subjectColor: string;
  chapterName: string;
  isGap: boolean;
  isSelected: boolean;
}

const COLOR_MAP: Record<string, string> = {
  primary: 'var(--primary)',
  ok: 'var(--ok)',
  warn: 'var(--warn)',
  danger: 'var(--danger)',
  violet: 'var(--violet)',
};

function ConceptNode({ data }: NodeProps<Node<ConceptNodeData>>) {
  const score = data.score;
  const tone =
    score === null ? 'var(--line-strong)' : score >= 85 ? 'var(--ok)' : score >= 65 ? 'var(--primary)' : score >= 45 ? 'var(--warn)' : 'var(--danger)';
  return (
    <div
      className="w-[190px] rounded-[11px] border bg-surface px-2.5 py-2 shadow-sm transition-shadow hover:shadow-md"
      style={{
        borderColor: data.isSelected ? 'var(--primary)' : 'var(--line)',
        borderWidth: data.isSelected ? 2 : 1,
        boxShadow: data.isSelected ? '0 0 0 3px var(--primary-soft)' : undefined,
      }}
    >
      <div className="mb-1 flex items-center gap-1.5">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: COLOR_MAP[data.subjectColor] ?? 'var(--primary)' }} />
        <span className="truncate text-[10px] font-medium uppercase tracking-wide text-ink-3">{data.chapterName}</span>
        {data.isGap && <span className="ml-auto text-[9px] font-semibold text-warn">lacune</span>}
      </div>
      <p className="line-clamp-2 text-[12px] font-semibold leading-snug text-ink">{data.label}</p>
      <div className="mt-1.5 flex items-center gap-1.5">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-3">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${score ?? 0}%`, background: tone }}
          />
        </div>
        <span className="text-[10px] tabular-nums text-ink-3">{score === null ? '—' : `${score}%`}</span>
      </div>
      <div
        className="absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full border border-surface"
        style={{ background: 'var(--line-strong)' }}
      />
    </div>
  );
}

const nodeTypes = { concept: ConceptNode };

function layoutConcepts(concepts: Concept[]): Record<string, { x: number; y: number }> {
  const bySubject = new Map<string, Concept[]>();
  for (const c of concepts) {
    bySubject.set(c.subjectId, [...(bySubject.get(c.subjectId) ?? []), c]);
  }
  const positions: Record<string, { x: number; y: number }> = {};
  let subjectIndex = 0;
  for (const [, list] of bySubject) {
    // tri topologique simple : les notions sans prérequis d'abord
    const remaining = [...list];
    const ordered: Concept[] = [];
    const placed = new Set<string>();
    while (remaining.length) {
      const next = remaining.find((c) => c.prerequisiteIds.every((p) => !list.some((l) => l.id === p) || placed.has(p)));
      if (!next) break;
      ordered.push(next);
      placed.add(next.id);
      remaining.splice(remaining.indexOf(next), 1);
    }
    ordered.push(...remaining);
    ordered.forEach((concept, i) => {
      positions[concept.id] = {
        x: 60 + (i % 4) * 240,
        y: subjectIndex * 300 + Math.floor(i / 4) * 118,
      };
    });
    subjectIndex += 1;
  }
  return positions;
}

const SUBJECT_COLORS: Record<string, string> = {
  primary: 'var(--primary)',
  ok: 'var(--ok)',
  warn: 'var(--warn)',
  danger: 'var(--danger)',
  violet: 'var(--violet)',
};

function BrainCanvas() {
  const [params, setParams] = useSearchParams();
  const selectedFromUrl = params.get('concept');
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [chapterFilter, setChapterFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState<'all' | 'faible' | 'non-evalue' | 'solide'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(selectedFromUrl);
  const [modal, setModal] = useState<'none' | 'create' | 'edit' | 'link' | 'path'>('none');
  const [linkDraft, setLinkDraft] = useState({ source: '', target: '', kind: 'prerequis' as 'prerequis' | 'lie' });
  const [form, setForm] = useState({ title: '', description: '', subjectId: '', chapterId: '', prerequisiteIds: [] as string[] });
  const { fitView } = useReactFlow();
  const { confirm } = useConfirm();
  const canvasRef = useRef<HTMLDivElement>(null);

  const { data: subjects } = useLiveQuery<Subject[]>(() => getDB().subjects.orderBy('order').toArray());
  const { data: concepts, loading } = useLiveQuery<Concept[]>(() => getDB().concepts.toArray());
  const { data: links } = useLiveQuery<ConceptLink[]>(() => getDB().conceptLinks.toArray());
  const { data: mastery } = useLiveQuery(() => getDB().mastery.toArray());
  const { data: chapters } = useLiveQuery(() => getDB().chapters.toArray());
  const { data: exercises } = useLiveQuery<Exercise[]>(() => getDB().exercises.toArray());
  const { data: mistakes } = useLiveQuery(() => getDB().mistakes.toArray());

  const scoreByConcept = useMemo(() => {
    const map = new Map<string, number | null>();
    for (const record of mastery) map.set(record.conceptId, record.score);
    return map;
  }, [mastery]);

  const gaps = useMemo(() => detectGaps(concepts, mastery), [concepts, mastery]);
  const gapIds = useMemo(() => new Set(gaps.map((g) => g.conceptId)), [gaps]);

  const subjectById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const chapterById = useMemo(() => new Map(chapters.map((c) => [c.id, c])), [chapters]);
  const conceptById = useMemo(() => new Map(concepts.map((c) => [c.id, c])), [concepts]);

  const recommendations = useMemo(
    () =>
      buildRecommendations({
        concepts,
        mastery,
        mistakes,
        attempts: [],
      }),
    [concepts, mastery, mistakes],
  );

  const visibleConcepts = useMemo(() => {
    const q = search.toLowerCase().trim();
    return concepts.filter((concept) => {
      if (subjectFilter !== 'all' && concept.subjectId !== subjectFilter) return false;
      if (chapterFilter !== 'all' && concept.chapterId !== chapterFilter) return false;
      const score = scoreByConcept.get(concept.id) ?? null;
      if (levelFilter === 'faible' && !(score !== null && score < 45)) return false;
      if (levelFilter === 'non-evalue' && score !== null) return false;
      if (levelFilter === 'solide' && !(score !== null && score >= 65)) return false;
      if (q) {
        const haystack = `${concept.title} ${concept.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [concepts, search, subjectFilter, chapterFilter, levelFilter, scoreByConcept]);

  const positions = useMemo(() => layoutConcepts(visibleConcepts), [visibleConcepts]);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node<ConceptNodeData>>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  useEffect(() => {
    setNodes(
      visibleConcepts.map((concept) => ({
        id: concept.id,
        type: 'concept',
        position: positions[concept.id] ?? concept.position ?? { x: 0, y: 0 },
        data: {
          label: concept.title,
          score: scoreByConcept.get(concept.id) ?? null,
          subjectColor: subjectById.get(concept.subjectId)?.color ?? 'primary',
          chapterName: chapterById.get(concept.chapterId)?.name ?? '',
          isGap: gapIds.has(concept.id),
          isSelected: concept.id === selectedId,
        },
      })),
    );
  }, [visibleConcepts, scoreByConcept, subjectById, chapterById, gapIds, selectedId, positions, setNodes]);

  useEffect(() => {
    const visibleIds = new Set(visibleConcepts.map((c) => c.id));
    setEdges(
      links
        .filter((link) => visibleIds.has(link.sourceId) && visibleIds.has(link.targetId))
        .map((link) => ({
          id: link.id,
          source: link.sourceId,
          target: link.targetId,
          animated: link.kind === 'prerequis',
          style: {
            stroke: link.verified ? 'var(--line-strong)' : 'var(--warn)',
            strokeWidth: link.kind === 'prerequis' ? 1.6 : 1,
            strokeDasharray: link.verified ? undefined : '4 3',
          },
          label: link.verified ? undefined : 'à vérifier',
          labelStyle: { fontSize: 9, fill: 'var(--warn)' },
          labelBgStyle: { fill: 'var(--surface)' },
          markerEnd: { type: 'arrowclosed' as never, width: 14, height: 14, color: 'var(--line-strong)' },
        })),
    );
  }, [links, visibleConcepts, setEdges]);

  const didFit = useRef(false);
  useEffect(() => {
    if (didFit.current || !nodes.length) return;
    const timer = window.setTimeout(() => {
      void fitView({ padding: 0.14, duration: 320 });
      didFit.current = true;
    }, 120);
    return () => window.clearTimeout(timer);
  }, [nodes.length, fitView]);

  const onConnect = useCallback(
    async (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      const exists = links.some(
        (l) => l.sourceId === connection.source && l.targetId === connection.target,
      );
      if (exists) {
        notify('Ce lien existe déjà', { tone: 'error' });
        return;
      }
      const newLink: ConceptLink = {
        id: uid('lnk'),
        sourceId: connection.source,
        targetId: connection.target,
        kind: 'prerequis',
        verified: true,
        createdAt: Date.now(),
      };
      // Création dans les deux sens : table de liens + prérequis de la notion cible.
      const target = await getDB().concepts.get(connection.target);
      if (target && !target.prerequisiteIds.includes(connection.source)) {
        await getDB().concepts.put({
          ...target,
          prerequisiteIds: [...target.prerequisiteIds, connection.source],
          updatedAt: Date.now(),
        });
      }
      await getDB().conceptLinks.put(newLink);
      setEdges((eds) => addEdge({ id: newLink.id, source: newLink.sourceId, target: newLink.targetId }, eds));
      emit('concept:updated', { conceptId: connection.target });
      notify('Relation de prérequis ajoutée', { tone: 'success' });
    },
    [links, setEdges],
  );

  const selectedConcept = selectedId ? conceptById.get(selectedId) ?? null : null;

  const selectedExercises = useMemo(
    () => exercises.filter((e) => e.conceptId === selectedId),
    [exercises, selectedId],
  );

  const learningPath = useMemo(
    () => (selectedId ? buildLearningPath(selectedId, concepts, mastery) : []),
    [selectedId, concepts, mastery],
  );

  async function saveConcept() {
    if (!form.title.trim() || !form.subjectId || !form.chapterId) {
      notify('Champs requis manquants', { description: 'Titre, matière et chapitre sont nécessaires.', tone: 'error' });
      return;
    }
    if (modal === 'edit' && selectedConcept) {
      await getDB().concepts.put({
        ...selectedConcept,
        title: form.title.trim(),
        description: form.description.trim(),
        subjectId: form.subjectId,
        chapterId: form.chapterId,
        prerequisiteIds: form.prerequisiteIds,
        updatedAt: Date.now(),
      });
      await syncLinks(selectedConcept.id, form.prerequisiteIds);
      emit('concept:updated', { conceptId: selectedConcept.id });
      notify('Notion modifiée', { tone: 'success' });
    } else {
      const concept: Concept = {
        id: uid('c'),
        subjectId: form.subjectId,
        chapterId: form.chapterId,
        title: form.title.trim(),
        description: form.description.trim(),
        prerequisiteIds: form.prerequisiteIds,
        resources: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await getDB().concepts.put(concept);
      await syncLinks(concept.id, form.prerequisiteIds);
      emit('concept:created', { conceptId: concept.id, subjectId: concept.subjectId });
      await addTimelineEvent({
        module: 'brain',
        kind: 'notion',
        title: `Notion créée : ${concept.title}`,
        subjectId: concept.subjectId,
        conceptIds: [concept.id],
      });
      setSelectedId(concept.id);
      notify('Notion créée', { tone: 'success' });
    }
    setModal('none');
  }

  async function syncLinks(targetId: string, prerequisiteIds: string[]) {
    const db = getDB();
    const existing = await db.conceptLinks.where('targetId').equals(targetId).filter(link => link.kind === 'prerequis').toArray();
    for (const link of existing) {
      if (!prerequisiteIds.includes(link.sourceId)) await db.conceptLinks.delete(link.id);
    }
    for (const source of prerequisiteIds) {
      const id = `lnk_${source}__${targetId}`;
      if (!(await db.conceptLinks.get(id))) {
        await db.conceptLinks.put({ id, sourceId: source, targetId, kind: 'prerequis', verified: true, createdAt: Date.now() });
      }
    }
  }

  async function deleteConcept() {
    if (!selectedConcept) return;
    const ok = await confirm({
      title: `Supprimer « ${selectedConcept.title} » ?`,
      description:
        'La notion et ses relations seront supprimées. Les tentatives et erreurs associées sont conservées mais ne seront plus rattachées à cette notion.',
      confirmLabel: 'Supprimer la notion',
      danger: true,
    });
    if (!ok) return;
    const db = getDB();
    await db.concepts.delete(selectedConcept.id);
    const related = await db.conceptLinks.filter((l) => l.sourceId === selectedConcept.id || l.targetId === selectedConcept.id).toArray();
    await Promise.all(related.map((l) => db.conceptLinks.delete(l.id)));
    setSelectedId(null);
    notify('Notion supprimée', { tone: 'success' });
  }

  async function addLink() {
    if (!linkDraft.source || !linkDraft.target || linkDraft.source === linkDraft.target) {
      notify('Relation invalide', { description: 'Choisissez deux notions différentes.', tone: 'error' });
      return;
    }
    const exists = links.some(
      (l) => l.sourceId === linkDraft.source && l.targetId === linkDraft.target && l.kind === linkDraft.kind,
    );
    if (exists) {
      notify('Ce lien existe déjà', { tone: 'error' });
      return;
    }
    await getDB().conceptLinks.put({
      id: uid('lnk'),
      sourceId: linkDraft.source,
      targetId: linkDraft.target,
      kind: linkDraft.kind,
      verified: true,
      createdAt: Date.now(),
    });
    if (linkDraft.kind === 'prerequis') {
      const target = await getDB().concepts.get(linkDraft.target);
      if (target && !target.prerequisiteIds.includes(linkDraft.source)) {
        await getDB().concepts.put({ ...target, prerequisiteIds: [...target.prerequisiteIds, linkDraft.source], updatedAt: Date.now() });
      }
    }
    setModal('none');
    notify('Lien ajouté', { tone: 'success' });
  }

  async function toggleVerified(linkId: string, verified: boolean) {
    const link = links.find((l) => l.id === linkId);
    if (!link) return;
    await getDB().conceptLinks.put({ ...link, verified });
    notify(verified ? 'Relation vérifiée' : 'Relation marquée à vérifier', { tone: 'success' });
  }

  async function deleteLink(linkId: string) {
    const link = links.find((l) => l.id === linkId);
    if (!link) return;
    const ok = await confirm({
      title: 'Supprimer cette relation ?',
      description: 'Le prérequis sera retiré de la notion cible.',
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    await getDB().conceptLinks.delete(linkId);
    const target = await getDB().concepts.get(link.targetId);
    if (target) {
      await getDB().concepts.put({
        ...target,
        prerequisiteIds: target.prerequisiteIds.filter((p) => p !== link.sourceId),
        updatedAt: Date.now(),
      });
    }
  }

  function exportMap(format: 'json' | 'mmd') {
    const safe = (s: string) => s.replace(/["\n]/g, ' ');
    if (format === 'json') {
      const payload = {
        format: 'studyx-brain-map',
        exportedAt: new Date().toISOString(),
        concepts: visibleConcepts.map((c) => ({
          id: c.id, title: c.title, subject: subjectById.get(c.subjectId)?.name, chapter: chapterById.get(c.chapterId)?.name,
          prerequisites: c.prerequisiteIds, mastery: scoreByConcept.get(c.id) ?? null,
        })),
        links,
      };
      writeFileDownload(JSON.stringify(payload, null, 2), 'studyx-brain.json', 'application/json');
    } else {
      const lines = ['graph LR'];
      for (const c of visibleConcepts) lines.push(`  ${c.id}["${safe(c.title)}"]`);
      for (const l of links) {
        if (!conceptById.has(l.sourceId) || !conceptById.has(l.targetId)) continue;
        lines.push(`  ${l.sourceId} --> ${l.targetId}`);
      }
      writeFileDownload(lines.join('\n'), 'studyx-brain.mmd', 'text/plain');
    }
    notify('Carte exportée', { description: format === 'json' ? 'Fichier JSON téléchargé.' : 'Diagramme Mermaid téléchargé.', tone: 'success' });
  }

  const filteredChapters = chapters.filter((c) => subjectFilter === 'all' || c.subjectId === subjectFilter);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Spinner label="Construction de la carte des connaissances…" />
      </div>
    );
  }

  return (
    <div>
      <Link to="/brain/universe" className="btn btn-soft"><Network size={16}/> Explorer Brain Universe</Link>
      <PageHeader
        eyebrow="Module 01"
        title="STUDYX Brain"
        description="Carte interactive des notions et de leurs prérequis. Toutes les relations sont modifiables, et les lacunes sont calculées à partir de vos résultats réels."
        actions={
          <>
            <Button variant="outline" icon={<Download size={14} />} onClick={() => exportMap('json')}>Exporter (JSON)</Button>
            <Button variant="outline" icon={<GitBranch size={14} />} onClick={() => exportMap('mmd')}>Mermaid</Button>
            <Button
              variant="primary"
              icon={<Plus size={15} />}
              onClick={() => {
                setForm({ title: '', description: '', subjectId: subjects[0]?.id ?? '', chapterId: '', prerequisiteIds: [] });
                setModal('create');
              }}
            >
              Nouvelle notion
            </Button>
          </>
        }
      />

      <div className="grid gap-3 lg:grid-cols-[1fr_330px]">
        <div className="space-y-2.5">
          <Card padding="sm" className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[160px] flex-1">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3" />
              <input
                className="input pl-8"
                placeholder="Rechercher une notion…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Rechercher une notion"
              />
            </div>
            <Select value={subjectFilter} onChange={(e) => { setSubjectFilter(e.target.value); setChapterFilter('all'); }} aria-label="Filtrer par matière" className="w-auto">
              <option value="all">Toutes les matières</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Select value={chapterFilter} onChange={(e) => setChapterFilter(e.target.value)} aria-label="Filtrer par chapitre" className="w-auto">
              <option value="all">Tous les chapitres</option>
              {filteredChapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Select value={levelFilter} onChange={(e) => setLevelFilter(e.target.value as typeof levelFilter)} aria-label="Filtrer par maîtrise" className="w-auto">
              <option value="all">Toute maîtrise</option>
              <option value="faible">Fragile (&lt; 45 %)</option>
              <option value="solide">Solide (≥ 65 %)</option>
              <option value="non-evalue">Non évaluée</option>
            </Select>
            <Button variant="ghost" size="sm" icon={<Link2 size={13} />} onClick={() => setModal('link')}>Relier</Button>
            <Button variant="ghost" size="sm" icon={<Route size={13} />} onClick={() => fitView({ duration: 400, padding: 0.2 })}>Recadrer</Button>
          </Card>

          <div ref={canvasRef} className="relative h-[520px] overflow-hidden rounded-[14px] border border-line bg-surface-2 sm:h-[600px]">
            {visibleConcepts.length === 0 ? (
              <div className="flex h-full items-center justify-center p-6">
                <EmptyState
                  icon={<Network size={18} />}
                  title="Aucune notion ne correspond aux filtres"
                  description="Modifiez la recherche ou les filtres. Les notions créées apparaissent immédiatement ici."
                />
              </div>
            ) : (
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                nodeTypes={nodeTypes}
                onNodeClick={(_, node) => {
                  setSelectedId(node.id);
                  setParams({ concept: node.id }, { replace: true });
                }}
                onPaneClick={() => setSelectedId(null)}
                fitView
                minZoom={0.2}
                maxZoom={1.8}
                proOptions={{ hideAttribution: true }}
                colorMode={document.documentElement.dataset.theme==='apple-dark' ? 'dark' : 'light'}
              >
                <Background variant={BackgroundVariant.Dots} gap={18} size={1.2} color="var(--line-strong)" />
                <Controls showInteractive={false} />
                <MiniMap
                  pannable
                  zoomable
                  nodeColor={(node) => {
                    const score = (node.data as ConceptNodeData).score;
                    return score === null ? '#c9d3e0' : score >= 65 ? '#5b8dd6' : score >= 45 ? '#c98a1f' : '#cf5252';
                  }}
                  maskColor="rgba(120,133,154,0.12)"
                  style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10 }}
                />
              </ReactFlow>
            )}
            <div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-line bg-surface/95 px-2 py-1 text-[10.5px] text-ink-3 shadow-sm">
              {visibleConcepts.length} notion(s) · {links.filter((l) => visibleConcepts.some((c) => c.id === l.sourceId) && visibleConcepts.some((c) => c.id === l.targetId)).length} relation(s)
            </div>
          </div>
        </div>

        <aside className="space-y-3">
          {selectedConcept ? (
            <Card padding="md">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-medium uppercase tracking-wide text-ink-3">
                    {subjectById.get(selectedConcept.subjectId)?.name} · {chapterById.get(selectedConcept.chapterId)?.name}
                  </p>
                  <h2 className="mt-0.5 text-[15px] font-semibold leading-tight">{selectedConcept.title}</h2>
                </div>
                <Button variant="ghost" size="sm" icon={<X size={14} />} onClick={() => { setSelectedId(null); setParams({}, { replace: true }); }} aria-label="Fermer le détail" />
              </div>
              <MasteryBadge score={scoreByConcept.get(selectedConcept.id) ?? null} />
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink-2">{selectedConcept.description}</p>{selectedConcept.id.startsWith('lesson:')&&<div className="mt-3 flex flex-wrap gap-2"><a className="btn btn-soft" href={'#/lecon/'+encodeURIComponent(selectedConcept.chapterId)}>Ouvrir le cours</a><a className="btn btn-outline" href={'#/entrainement?lesson='+encodeURIComponent(selectedConcept.chapterId)}>M’entraîner</a></div>}
              {selectedConcept.id.startsWith('lesson:') && mapsOfLesson(selectedConcept.chapterId).length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2" aria-label="Cartes mentales du chapitre">
                  {mapsOfLesson(selectedConcept.chapterId).map(map => (
                    <li key={map.id}><a className="btn btn-outline" href={`#/carte/${map.id}`}>{map.title}</a></li>
                  ))}
                </ul>
              )}

              <div className="mt-3">
                <p className="section-title mb-1">Prérequis</p>
                {selectedConcept.prerequisiteIds.length ? (
                  <div className="flex flex-wrap gap-1">
                    {selectedConcept.prerequisiteIds.map((pid) => {
                      const pre = conceptById.get(pid);
                      return (
                        <button
                          key={pid}
                          onClick={() => { setSelectedId(pid); setParams({ concept: pid }, { replace: true }); }}
                          className="chip chip-primary hover:brightness-95"
                        >
                          {pre?.title ?? pid}
                          <span className="opacity-70">{scoreByConcept.get(pid) ?? '—'}{scoreByConcept.get(pid) !== null && scoreByConcept.get(pid) !== undefined ? ' %' : ''}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11.5px] text-ink-3">Aucun prérequis déclaré.</p>
                )}
              </div>

              <div className="mt-3">
                <p className="section-title mb-1">Relations</p>
                <div className="space-y-1">
                  {links.filter((l) => l.sourceId === selectedConcept.id || l.targetId === selectedConcept.id).map((link) => {
                    const otherId = link.sourceId === selectedConcept.id ? link.targetId : link.sourceId;
                    const direction = link.sourceId === selectedConcept.id ? '→' : '←';
                    return (
                      <div key={link.id} className="flex items-center gap-1.5 rounded-lg bg-surface-2 px-2 py-1 text-[11.5px]">
                        <span className="truncate">
                          {direction} {conceptById.get(otherId)?.title ?? otherId}
                        </span>
                        <button
                          onClick={() => toggleVerified(link.id, !link.verified)}
                          className={link.verified ? 'ml-auto text-ok' : 'ml-auto text-warn'}
                          title={link.verified ? 'Vérifiée' : 'À vérifier'}
                        >
                          <Sparkles size={11} />
                        </button>
                        <button onClick={() => deleteLink(link.id)} className="text-ink-3 hover:text-danger" aria-label="Supprimer la relation">
                          <Trash2 size={11} />
                        </button>
                      </div>
                    );
                  })}
                  {!links.some((l) => l.sourceId === selectedConcept.id || l.targetId === selectedConcept.id) && (
                    <p className="text-[11.5px] text-ink-3">Aucune relation.</p>
                  )}
                </div>
              </div>

              <div className="mt-3">
                <p className="section-title mb-1">Exercices liés ({selectedExercises.length})</p>
                {selectedExercises.length ? (
                  <ul className="space-y-0.5">
                    {selectedExercises.slice(0, 4).map((e) => (
                      <li key={e.id} className="truncate text-[11.5px] text-ink-2">• {e.title}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11.5px] text-ink-3">Aucun exercice rattaché pour l’instant.</p>
                )}
              </div>

              <div className="mt-3 flex gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setForm({
                      title: selectedConcept.title,
                      description: selectedConcept.description,
                      subjectId: selectedConcept.subjectId,
                      chapterId: selectedConcept.chapterId,
                      prerequisiteIds: selectedConcept.prerequisiteIds,
                    });
                    setModal('edit');
                  }}
                >
                  Modifier
                </Button>
                <Button size="sm" variant="ghost" icon={<Route size={13} />} onClick={() => setModal('path')}>
                  Parcours
                </Button>
                <Button size="sm" variant="ghost" icon={<Trash2 size={13} />} onClick={deleteConcept} aria-label="Supprimer la notion" className="ml-auto" />
              </div>
            </Card>
          ) : (
            <Card padding="md">
              <SectionHeader title="Sélection" description="Cliquez sur une notion pour afficher son détail, ses prérequis et son parcours." icon={<Layers size={15} />} />
              <EmptyState
                icon={<Network size={17} />}
                title="Aucune notion sélectionnée"
                description="Astuce : utilisez la palette Cmd/Ctrl + K pour ouvrir directement une notion."
              />
            </Card>
          )}

          <Card padding="md">
            <SectionHeader
              title={`Lacunes détectées (${gaps.length})`}
              description="Prérequis non maîtrisés sur une notion fragile ou non évaluée."
              icon={<Filter size={15} />}
            />
            {gaps.length ? (
              <div className="space-y-1.5">
                {gaps.slice(0, 5).map((gap) => (
                  <button
                    key={gap.conceptId}
                    onClick={() => { setSelectedId(gap.conceptId); setParams({ concept: gap.conceptId }, { replace: true }); }}
                    className="w-full rounded-[10px] border border-line bg-surface px-2.5 py-1.5 text-left hover:bg-surface-2"
                  >
                    <p className="truncate text-[12px] font-medium">{gap.title}</p>
                    <p className="truncate text-[11px] text-ink-3">
                      Manque : {gap.missingPrerequisites.map((p) => p.title).join(', ')}
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[12px] leading-relaxed text-ink-3">
                Aucune lacune de prérequis détectée à partir des données actuelles.
              </p>
            )}
          </Card>

          <Card padding="md">
            <SectionHeader title="Révisions recommandées" description="Calcul local, explicable, sans modèle externe." icon={<Sparkles size={15} />} />
            {recommendations.length ? (
              <ol className="space-y-1.5">
                {recommendations.slice(0, 5).map((rec) => (
                  <li key={rec.conceptId}>
                    <button
                      onClick={() => { setSelectedId(rec.conceptId); setParams({ concept: rec.conceptId }, { replace: true }); }}
                      className="w-full rounded-[10px] px-2 py-1.5 text-left hover:bg-surface-2"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[12px] font-medium">{rec.title}</span>
                        <Badge tone={rec.priorityScore > 45 ? 'danger' : rec.priorityScore > 25 ? 'warn' : 'primary'} className="ml-auto">
                          {rec.priorityScore}
                        </Badge>
                      </div>
                      <p className="line-clamp-2 text-[11px] leading-snug text-ink-3">{rec.reasons[0]}</p>
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-[12px] text-ink-3">Aucune recommandation : vos notions évaluées sont stables.</p>
            )}
          </Card>
        </aside>
      </div>

      {/* Modale création / édition */}
      <Modal
        open={modal === 'create' || modal === 'edit'}
        onClose={() => setModal('none')}
        title={modal === 'edit' ? 'Modifier la notion' : 'Nouvelle notion'}
        description="Les notions alimentent Brain, Mastery, Mistakes, Briefing et Command."
        footer={
          <>
            <Button variant="outline" onClick={() => setModal('none')}>Annuler</Button>
            <Button variant="primary" onClick={saveConcept}>{modal === 'edit' ? 'Enregistrer' : 'Créer la notion'}</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Titre" htmlFor="c-title">
            <Input id="c-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex. Forme canonique" />
          </Field>
          <Field label="Description" htmlFor="c-desc">
            <Textarea id="c-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Ce que l’élève doit savoir faire…" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Matière" htmlFor="c-subject">
              <Select
                id="c-subject"
                value={form.subjectId}
                onChange={(e) => setForm({ ...form, subjectId: e.target.value, chapterId: '' })}
              >
                <option value="">Choisir…</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </Field>
            <Field label="Chapitre" htmlFor="c-chapter">
              <Select id="c-chapter" value={form.chapterId} onChange={(e) => setForm({ ...form, chapterId: e.target.value })}>
                <option value="">Choisir…</option>
                {chapters.filter((c) => c.subjectId === form.subjectId).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Prérequis" hint="Sélection multiple — utilisez Cmd/Ctrl pour choisir plusieurs notions.">
            <select
              multiple
              className="input h-auto min-h-[92px] py-1"
              value={form.prerequisiteIds}
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions).map((o) => o.value);
                setForm({ ...form, prerequisiteIds: values });
              }}
            >
              {concepts
                .filter((c) => c.id !== selectedConcept?.id)
                .map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </Field>
        </div>
      </Modal>

      {/* Modale lien */}
      <Modal
        open={modal === 'link'}
        onClose={() => setModal('none')}
        title="Créer une relation"
        description="Reliez deux notions : prérequis orienté, ou simple lien de proximité."
        footer={
          <>
            <Button variant="outline" onClick={() => setModal('none')}>Annuler</Button>
            <Button variant="primary" onClick={addLink}>Créer le lien</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Notion source (prérequis)">
            <Select value={linkDraft.source} onChange={(e) => setLinkDraft({ ...linkDraft, source: e.target.value })}>
              <option value="">Choisir…</option>
              {concepts.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </Select>
          </Field>
          <Field label="Notion cible">
            <Select value={linkDraft.target} onChange={(e) => setLinkDraft({ ...linkDraft, target: e.target.value })}>
              <option value="">Choisir…</option>
              {concepts.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </Select>
          </Field>
          <Field label="Type de relation">
            <Select value={linkDraft.kind} onChange={(e) => setLinkDraft({ ...linkDraft, kind: e.target.value as 'prerequis' | 'lie' })}>
              <option value="prerequis">Prérequis (orienté)</option>
              <option value="lie">Proximité (non orienté)</option>
            </Select>
          </Field>
        </div>
      </Modal>

      {/* Modale parcours */}
      <Modal
        open={modal === 'path'}
        onClose={() => setModal('none')}
        title={`Parcours vers « ${selectedConcept?.title ?? ''} »`}
        description="Tri topologique des prérequis, filtré sur les notions non maîtrisées."
        size="lg"
      >
        {learningPath.length ? (
          <ol className="space-y-2">
            {learningPath.map((step, index) => (
              <li key={step.conceptId} className="flex gap-3 rounded-[10px] border border-line p-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary-soft text-[11px] font-semibold text-primary-ink">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-medium">{step.title}</p>
                  <p className="text-[11.5px] text-ink-3">{step.reason} · ~{step.estimatedMinutes} min</p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState
            title="Aucune étape nécessaire"
            description="Cette notion n’a pas de prérequis non maîtrisé enregistré. Vous pouvez la réviser directement."
          />
        )}
      </Modal>
    </div>
  );
}

export function BrainPage() {
  return (
    <ReactFlowProvider>
      <BrainCanvas />
    </ReactFlowProvider>
  );
}
