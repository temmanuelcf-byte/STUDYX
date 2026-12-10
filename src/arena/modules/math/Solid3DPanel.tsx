import { lazy, Suspense, useState } from 'react';
import { Box, Circle, ConeIcon, Cylinder, Loader2, Triangle, Waves } from 'lucide-react';
import { Button, Card, Field, Input, SectionHeader, Select } from '../../shared/components/ui';
import { Badge } from '../../shared/components/Badge';

/* Three.js et React Three Fiber ne sont chargés que dans cet onglet. */
const Scene = lazy(() => import('./Scene3D'));

type Solid = 'cube' | 'sphere' | 'cone' | 'cylindre' | 'pyramide' | 'plan' | 'surface';

const SOLIDS: Array<{ id: Solid; label: string; icon: typeof Box; hint: string }> = [
  { id: 'cube', label: 'Cube', icon: Box, hint: 'Arêtes de longueur a, volume a³.' },
  { id: 'sphere', label: 'Sphère', icon: Circle, hint: 'Volume 4/3 π r³.' },
  { id: 'cone', label: 'Cône', icon: ConeIcon, hint: 'Volume 1/3 π r² h.' },
  { id: 'cylindre', label: 'Cylindre', icon: Cylinder, hint: 'Volume π r² h.' },
  { id: 'pyramide', label: 'Pyramide', icon: Triangle, hint: 'Volume 1/3 × base × hauteur.' },
  { id: 'plan', label: 'Plan', icon: Waves, hint: 'Plan d’équation z = ax + by + c.' },
  { id: 'surface', label: 'Surface', icon: Waves, hint: 'Surface z = sin(x)cos(y).' },
];

export function Solid3DPanel() {
  const [solid, setSolid] = useState<Solid>('cube');
  const [size, setSize] = useState(1.5);
  const [a, setA] = useState(0.3);
  const [b, setB] = useState(0.2);
  const [showGrid, setShowGrid] = useState(true);
  const [showAxes, setShowAxes] = useState(true);

  const volume = (() => {
    switch (solid) {
      case 'cube': return size ** 3;
      case 'sphere': return (4 / 3) * Math.PI * size ** 3;
      case 'cone': return (1 / 3) * Math.PI * size ** 2 * size * 2;
      case 'cylindre': return Math.PI * size ** 2 * size * 2;
      case 'pyramide': return (1 / 3) * (size * 2) ** 2 * size * 2;
      default: return null;
    }
  })();
  const area = (() => {
    switch (solid) {
      case 'cube': return 6 * size ** 2;
      case 'sphere': return 4 * Math.PI * size ** 2;
      case 'cylindre': return 2 * Math.PI * size * size * 3;
      case 'cone': return Math.PI * size * (size + Math.sqrt(size ** 2 + (size * 2) ** 2));
      default: return null;
    }
  })();

  return (
    <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
      <Card padding="md">
        <SectionHeader title="Visualisation 3D" description="Rotation à la souris ou au doigt, repère orthonormé, solides et surfaces." />
        <div className="h-[440px] overflow-hidden rounded-[11px] border border-line bg-surface-2">
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center gap-2 text-[12.5px] text-ink-3">
                <Loader2 size={14} className="animate-spin" /> Chargement du moteur 3D (Three.js)…
              </div>
            }
          >
            <Scene solid={solid} size={size} a={a} b={b} showGrid={showGrid} showAxes={showAxes} />
          </Suspense>
        </div>
        <p className="mt-1.5 text-[10.5px] text-ink-3">
          Three.js et React Three Fiber ne sont téléchargés qu’à l’ouverture de cet onglet (chargement différé).
        </p>
      </Card>

      <div className="space-y-3">
        <Card padding="md">
          <SectionHeader title="Solide" />
          <div className="grid grid-cols-2 gap-1.5">
            {SOLIDS.map((item) => (
              <button
                key={item.id}
                onClick={() => setSolid(item.id)}
                className={`flex items-center gap-1.5 rounded-[9px] border px-2 py-1.5 text-left text-[12px] transition-colors ${solid === item.id ? 'border-primary bg-primary-softer text-primary-ink' : 'border-line hover:bg-surface-2'}`}
              >
                <item.icon size={13} />
                {item.label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-ink-3">{SOLIDS.find((s) => s.id === solid)?.hint}</p>
        </Card>

        <Card padding="md">
          <SectionHeader title="Paramètres" />
          <div className="space-y-2">
            <Field label={`Taille : ${size.toFixed(1)}`}>
              <Input type="range" min={0.4} max={2.5} step={0.1} value={size} onChange={(e) => setSize(Number(e.target.value))} className="h-7 p-0" />
            </Field>
            {(solid === 'plan' || solid === 'surface') && (
              <>
                <Field label={`Coefficient a : ${a.toFixed(1)}`}>
                  <Input type="range" min={-1} max={1} step={0.1} value={a} onChange={(e) => setA(Number(e.target.value))} className="h-7 p-0" />
                </Field>
                <Field label={`Coefficient b : ${b.toFixed(1)}`}>
                  <Input type="range" min={-1} max={1} step={0.1} value={b} onChange={(e) => setB(Number(e.target.value))} className="h-7 p-0" />
                </Field>
              </>
            )}
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-[12px]">
                <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} /> grille
              </label>
              <label className="flex items-center gap-1.5 text-[12px]">
                <input type="checkbox" checked={showAxes} onChange={(e) => setShowAxes(e.target.checked)} /> axes
              </label>
            </div>
          </div>
        </Card>

        <Card padding="md">
          <SectionHeader title="Mesures" description="Formules exactes, calculées localement." />
          <ul className="space-y-1 text-[12px]">
            <li className="flex justify-between"><span className="text-ink-3">Volume</span><span className="font-mono">{volume !== null ? volume.toFixed(3) : '—'}</span></li>
            <li className="flex justify-between"><span className="text-ink-3">Aire (si applicable)</span><span className="font-mono">{area !== null ? area.toFixed(3) : '—'}</span></li>
            <li className="flex justify-between"><span className="text-ink-3">Unité</span><Badge>unités³ / unités²</Badge></li>
          </ul>
          <div className="mt-2 flex flex-wrap gap-1">
            <Badge tone="primary">repère orthonormé</Badge>
            <Badge tone="violet">vecteurs 3D affichés</Badge>
            <Badge tone="ok">rotation interactive</Badge>
          </div>
        </Card>
      </div>
    </div>
  );
}
