import {lazy} from 'react';
import { Calculator, Dumbbell, FunctionSquare, Shapes, Box, ArrowUpRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader, Tabs, Card, SectionHeader, Button } from '../../shared/components/ui';
import { Badge } from '../../shared/components/Badge';
import { CalculatorPanel } from './CalculatorPanel';
const GraphPanel=lazy(()=>import('./GraphPanel').then(m=>({default:m.GraphPanel})));
const GeometryPanel=lazy(()=>import('./GeometryPanel').then(m=>({default:m.GeometryPanel})));
const VectorsPanel=lazy(()=>import('./VectorsPanel').then(m=>({default:m.VectorsPanel})));
import { useLiveQuery } from '../../shared/hooks/useLiveQuery';
import { getDB } from '../../core/database/db';
import type { Exercise } from '../../core/types';
import { ExerciseRunner } from '../../shared/components/ExerciseRunner';
import { generateExercise } from '../../intelligence';
import { notify } from '../../core/store';
import { addTimelineEvent } from '../../core/database/timelineService';

type Tab = 'calculatrice' | 'graphiques' | 'geometrie' | 'vecteurs' | '3d' | 'entrainement';

export function MathPage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'calculatrice';
  const [generated, setGenerated] = useState<Exercise[]>([]);
  const [mode, setMode] = useState<'entrainement' | 'controle'>('entrainement');
  const [threeLoaded, setThreeLoaded] = useState(false);

  const { data: exercises } = useLiveQuery<Exercise[]>(() =>
    getDB().exercises.where('subjectId').equals('math').toArray(),
  );

  useEffect(() => {
    if (tab === '3d') setThreeLoaded(true);
  }, [tab]);

  function setTab(next: Tab) {
    const p = new URLSearchParams(params);
    p.set('tab', next);
    setParams(p, { replace: true });
  }

  const session = useMemo(() => {
    const pool = [...exercises, ...generated];
    return mode === 'controle' ? pool.slice(0, Math.min(6, pool.length)) : pool;
  }, [exercises, generated, mode]);

  function addGenerated() {
    const defs: Array<{ generator: string; conceptId: string; title: string; chapterId: string }> = [
      { generator: 'discriminant', conceptId: 'c_discriminant', title: 'Discriminant (généré)', chapterId: 'ch_math_1' },
      { generator: 'roots', conceptId: 'c_discriminant', title: 'Racines (généré)', chapterId: 'ch_math_1' },
      { generator: 'arithmetic-term', conceptId: 'c_suite_arith', title: 'Suite arithmétique (généré)', chapterId: 'ch_math_2' },
      { generator: 'geometric-term', conceptId: 'c_suite_geo', title: 'Suite géométrique (généré)', chapterId: 'ch_math_2' },
      { generator: 'linear-equation', conceptId: 'c_identites', title: 'Équation du premier degré (généré)', chapterId: 'ch_math_1' },
    ];
    const next: Exercise[] = [];
    for (const def of defs) {
      const result = generateExercise(def.generator, 2, Math.random());
      if (!result) continue;
      next.push({
        id: `gen_${def.generator}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        subjectId: 'math',
        chapterId: def.chapterId,
        conceptId: def.conceptId,
        title: def.title,
        prompt: result.prompt,
        latex: result.latex,
        kind: 'saisie',
        answer: result.answer,
        solution: result.solution,
        hints: [{ text: 'Décomposez l’étape de calcul avant de conclure.' }],
        difficulty: result.difficulty,
        generator: def.generator,
      });
    }
    setGenerated(next);
    notify('Exercices générés', { description: `${next.length} exercices issus de modèles validés.`, tone: 'success' });
  }

  async function finish(summary: { items: number; correct: number; durationMs: number }) {
    await addTimelineEvent({
      module: 'math',
      kind: 'serie',
      title: 'Série de mathématiques terminée',
      detail: `${summary.correct}/${summary.items} réussis`,
      subjectId: 'math',
      durationMs: summary.durationMs,
    });
    notify('Série terminée', { description: `${summary.correct}/${summary.items} réussis. Mastery et Mistakes sont à jour.`, tone: 'success' });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Module 09"
        title="STUDYX Math"
        description="Calcule, explore des courbes et des figures, puis vérifie tes connaissances avec des exercices corrigés."
        actions={<Badge tone="primary">Calcul et exploration · sur cet appareil</Badge>}
      />

      <div className="mb-3">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'calculatrice', label: 'Calculatrice', icon: <Calculator size={13} /> },
            { id: 'graphiques', label: 'Graphiques', icon: <FunctionSquare size={13} /> },
            { id: 'geometrie', label: 'Géométrie', icon: <Shapes size={13} /> },
            { id: 'vecteurs', label: 'Vecteurs', icon: <ArrowUpRight size={13} /> },
            { id: '3d', label: '3D', icon: <Box size={13} /> },
            { id: 'entrainement', label: 'Entraînement', icon: <Dumbbell size={13} /> },
          ]}
        />
      </div>

      {tab === 'calculatrice' && <CalculatorPanel />}
      {tab === 'graphiques' && <GraphPanel />}
      {tab === 'geometrie' && <GeometryPanel />}
      {tab === 'vecteurs' && <VectorsPanel />}
      {tab === '3d' && threeLoaded && (
        <ThreePanelLoader />
      )}
      {tab === 'entrainement' && (
        <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr]">
          <ExerciseRunner exercises={session} source="math" title="Entraînement mathématiques" sessionKind={mode} onFinished={finish} />
          <div className="space-y-3">
            <Card padding="md">
              <SectionHeader title="Mode" description="Le mode contrôle masque les indices visibles après validation." />
              <div className="flex gap-1.5">
                <Button size="sm" variant={mode === 'entrainement' ? 'primary' : 'outline'} onClick={() => setMode('entrainement')}>Entraînement</Button>
                <Button size="sm" variant={mode === 'controle' ? 'primary' : 'outline'} onClick={() => setMode('controle')}>Contrôle</Button>
              </div>
              <p className="mt-1.5 text-[11px] text-ink-3">{session.length} exercice(s) dans la série.</p>
            </Card>
            <Card padding="md">
              <SectionHeader title="Générateur d’exercices" description="Modèles validés, graines aléatoires : jamais de réponse inventée." />
              <Button size="sm" variant="primary" onClick={addGenerated}>Générer 5 exercices</Button>
              <ul className="mt-2 space-y-0.5 text-[11px] text-ink-3">
                <li>• discriminant et racines d’un trinôme</li>
                <li>• suites arithmétiques et géométriques</li>
                <li>• équations du premier degré</li>
              </ul>
            </Card>
            <Card padding="md" className="bg-surface-2">
              <p className="section-title mb-1">Chaînage des modules</p>
              <p className="text-[11.5px] leading-relaxed text-ink-3">
                Chaque réponse évaluée met à jour Mastery (score explicable), crée une erreur dans Mistakes en cas d’échec,
                déclenche une recommandation dans Brain et enregistre l’activité dans Timeline.
              </p>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

function ThreePanelLoader() {
  const [Panel, setPanel] = useState<null | React.ComponentType>(null);
  useEffect(() => {
    void import('./Solid3DPanel').then((m) => setPanel(() => m.Solid3DPanel));
  }, []);
  if (!Panel) {
    return (
      <Card padding="lg">
        <p className="text-[12.5px] text-ink-3">Chargement du module 3D…</p>
      </Card>
    );
  }
  return <Panel />;
}
