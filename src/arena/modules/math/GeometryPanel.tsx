import { useEffect, useRef, useState } from 'react';
import JXG from 'jsxgraph';
import { Button, Card, Field, Input, SectionHeader, Select } from '../../shared/components/ui';
import { Badge } from '../../shared/components/Badge';
import { themeColors } from '../../shared/utils/theme';

type Tool = 'point' | 'segment' | 'ligne' | 'cercle' | 'triangle' | 'polygone' | 'angle' | 'milieu' | 'translation';

const TOOL_LABELS: Record<Tool, string> = {
  point: 'Point',
  segment: 'Segment',
  ligne: 'Droite',
  cercle: 'Cercle',
  triangle: 'Triangle',
  polygone: 'Polygone',
  angle: 'Angle',
  milieu: 'Milieu',
  translation: 'Translation',
};

export function GeometryPanel() {
  const boardRef = useRef<HTMLDivElement>(null);
  const jsxRef = useRef<JXG.Board | null>(null);
  const [ready, setReady] = useState(0);
  const [tool, setTool] = useState<Tool>('point');
  const [pending, setPending] = useState<JXG.Point[]>([]);
  const [measurements, setMeasurements] = useState<string[]>([]);
  const [vector, setVector] = useState({ x: 2, y: 1 });
  const toolRef = useRef(tool);
  const pendingRef = useRef(pending);
  const vectorRef = useRef(vector);

  useEffect(() => { toolRef.current = tool; }, [tool]);
  useEffect(() => { pendingRef.current = pending; }, [pending]);
  useEffect(() => { vectorRef.current = vector; }, [vector]);

  useEffect(() => {
    if (!boardRef.current || jsxRef.current) return;
    const pal = themeColors();
    const b = JXG.JSXGraph.initBoard(boardRef.current, {
      boundingbox: [-6, 6, 8, -4],
      axis: true,
      grid: true,
      showNavigation: false,
      showCopyright: false,
      pan: { enabled: true },
      zoom: { wheel: true },
      defaultAxes: {
        x: { strokeColor: pal.ink3, strokeWidth: 1 },
        y: { strokeColor: pal.ink3, strokeWidth: 1 },
      },
    });

    b.on('down', (event: MouseEvent) => {
      if (event.shiftKey || event.button === 2) return;
      const coords = b.getUsrCoordsOfMouse(event);
      if (toolRef.current === 'point' || toolRef.current === 'segment' || toolRef.current === 'ligne' || toolRef.current === 'milieu') {
        const p = b.create('point', [coords[0], coords[1]], {
          name: String.fromCharCode(65 + Math.floor(Math.random() * 26)),
          size: 3,
          fillColor: pal.primary,
          strokeColor: pal.primary,
        }) as JXG.Point;
        if (toolRef.current === 'segment' || toolRef.current === 'ligne' || toolRef.current === 'milieu') {
          const next = [...pendingRef.current, p];
          setPending(next);
          if (next.length === 2) {
            if (toolRef.current === 'segment') {
              const seg = b.create('segment', [next[0], next[1]], { strokeColor: pal.primary, strokeWidth: 2 });
              b.create('text', [0.5 * (next[0].X() + next[1].X()), 0.5 * (next[0].Y() + next[1].Y()) + 0.3, () => seg.L().toFixed(2)], { fontSize: 10, strokeColor: pal.ink3 });
              setMeasurements((m) => [`Segment ${next[0].name}${next[1].name} = ${seg.L().toFixed(2)}`, ...m]);
            } else if (toolRef.current === 'ligne') {
              b.create('line', [next[0], next[1]], { strokeColor: pal.violet, strokeWidth: 1.6 });
            } else {
              const mid = b.create('midpoint', [next[0], next[1]], { name: 'M', size: 3, fillColor: pal.ok, strokeColor: pal.ok }) as JXG.Point;
              setMeasurements((m) => [`Milieu M(${mid.X().toFixed(2)} ; ${mid.Y().toFixed(2)})`, ...m]);
            }
            setPending([]);
          }
        } else {
          setMeasurements((m) => [`Point ${p.name}(${coords[0].toFixed(2)} ; ${coords[1].toFixed(2)})`, ...m]);
        }
      } else if (toolRef.current === 'cercle') {
        const next = [...pendingRef.current, b.create('point', [coords[0], coords[1]], { visible: false }) as JXG.Point];
        setPending(next);
        if (next.length === 2) {
          const circle = b.create('circle', [next[0], next[1]], { strokeColor: pal.primary, strokeWidth: 1.8, fillColor: pal.primary, fillOpacity: 0.06 });
          setMeasurements((m) => [`Cercle : rayon = ${circle.Radius().toFixed(2)} · aire ≈ ${(Math.PI * circle.Radius() ** 2).toFixed(2)}`, ...m]);
          setPending([]);
        }
      } else if (toolRef.current === 'triangle') {
        const next = [...pendingRef.current, b.create('point', [coords[0], coords[1]], { size: 3, fillColor: pal.primary, strokeColor: pal.primary }) as JXG.Point];
        setPending(next);
        if (next.length === 3) {
          const poly = b.create('polygon', next as never, { fillColor: pal.primary, fillOpacity: 0.1, borders: { strokeColor: pal.primary, strokeWidth: 1.8 } });
          const a = next[0].Dist(next[1]);
          const bb = next[1].Dist(next[2]);
          const c = next[2].Dist(next[0]);
          const s = (a + bb + c) / 2;
          const area = Math.sqrt(Math.max(0, s * (s - a) * (s - bb) * (s - c)));
          setMeasurements((m) => [`Triangle : côtés ${a.toFixed(2)} / ${bb.toFixed(2)} / ${c.toFixed(2)} · aire ≈ ${area.toFixed(2)}`, ...m]);
          void poly;
          setPending([]);
        }
      } else if (toolRef.current === 'polygone') {
        const next = [...pendingRef.current, b.create('point', [coords[0], coords[1]], { size: 3, fillColor: pal.primary, strokeColor: pal.primary }) as JXG.Point];
        setPending(next);
        if (next.length >= 3 && pendingRef.current.length >= 3) {
          b.create('polygon', next as never, { fillColor: pal.violet, fillOpacity: 0.1, borders: { strokeColor: pal.violet, strokeWidth: 1.8 } });
          setMeasurements((m) => [`Polygone à ${next.length} sommets`, ...m]);
          setPending([]);
        }
      } else if (toolRef.current === 'angle') {
        const next = [...pendingRef.current, b.create('point', [coords[0], coords[1]], { size: 3, fillColor: pal.primary, strokeColor: pal.primary }) as JXG.Point];
        setPending(next);
        if (next.length === 3) {
          const angle = b.create('angle', [next[0], next[1], next[2]], { radius: 0.8, fillColor: pal.warn, strokeColor: pal.warn });
          setMeasurements((m) => [`Angle ${next[0].name}${next[1].name}${next[2].name} ≈ ${angle.Value().toFixed(1)}°`, ...m]);
          setPending([]);
        }
      } else if (toolRef.current === 'translation') {
        const p = b.create('point', [coords[0], coords[1]], { size: 3, fillColor: pal.primary }) as JXG.Point;
        const t = b.create('transform', [vectorRef.current.x, vectorRef.current.y], { type: 'translate' });
        const image = b.create('point', [p, t], { name: `${p.name}'`, size: 3, fillColor: pal.ok, strokeColor: pal.ok }) as JXG.Point;
        b.create('segment', [p, image], { dash: 2, strokeColor: pal.ok });
        setMeasurements((m) => [`Translation de (${vectorRef.current.x} ; ${vectorRef.current.y}) appliquée à ${p.name} → ${image.name}`, ...m]);
      }
    });

    jsxRef.current = b;
    setReady((n) => n + 1);
    return () => {
      try {
        JXG.JSXGraph.freeBoard(b);
      } catch {
        /* ignore */
      }
      jsxRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function clearBoard() {
    const board = jsxRef.current;
    if (!board) return;
    board.suspendUpdate();
    board.objectsList.slice().forEach((obj) => {
      try {
        board.removeObject(obj as never);
      } catch {
        /* ignoré */
      }
    });
    board.unsuspendUpdate();
    setPending([]);
    setMeasurements([]);
  }

  function applyTransformation(kind: 'rotation' | 'homothetie') {
    const board = jsxRef.current;
    if (!board) return;
    const pal = themeColors();
    const angle = Math.PI / 6;
    const t = kind === 'rotation'
      ? board.create('transform', [angle, [0, 0]], { type: 'rotate' })
      : board.create('transform', [1.5, [0, 0]], { type: 'scale' });
    const p = board.create('point', [2, 1], { size: 3, fillColor: pal.primary });
    const image = board.create('point', [p, t], { name: kind === 'rotation' ? "R" : "H", size: 3, fillColor: pal.ok });
    board.create('segment', [p, image], { dash: 2 });
    setMeasurements((m) => [
      kind === 'rotation'
        ? 'Rotation de 30° autour de l’origine appliquée au point (2 ; 1).'
        : 'Homothétie de rapport 1,5 autour de l’origine appliquée au point (2 ; 1).',
      ...m,
    ]);
  }

  return (
    <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
      <Card padding="md">
        <SectionHeader title="Construction géométrique" description="Cliquez dans le repère pour placer les éléments de l’outil sélectionné." />
        <div ref={boardRef} key={`board-${ready > 0 ? 'ready' : 'init'}`} className="h-[420px] w-full overflow-hidden rounded-[11px] border border-line bg-surface" />
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Select value={tool} onChange={(e) => { setTool(e.target.value as Tool); setPending([]); }} className="w-auto" aria-label="Outil de construction">
            {(Object.keys(TOOL_LABELS) as Tool[]).map((t) => <option key={t} value={t}>{TOOL_LABELS[t]}</option>)}
          </Select>
          {tool === 'translation' && (
            <div className="flex items-center gap-1">
              <Input type="number" step={0.5} value={vector.x} onChange={(e) => setVector({ ...vector, x: Number(e.target.value) })} className="w-16" aria-label="Composante x du vecteur" />
              <Input type="number" step={0.5} value={vector.y} onChange={(e) => setVector({ ...vector, y: Number(e.target.value) })} className="w-16" aria-label="Composante y du vecteur" />
            </div>
          )}
          <Badge tone="primary">{TOOL_LABELS[tool]}</Badge>
          {pending.length > 0 && <Badge tone="warn">{pending.length} point(s) sélectionné(s)</Badge>}
          <Button size="sm" variant="outline" onClick={() => applyTransformation('rotation')}>Rotation 30°</Button>
          <Button size="sm" variant="outline" onClick={() => applyTransformation('homothetie')}>Homothétie 1,5</Button>
          <Button size="sm" variant="ghost" onClick={clearBoard} className="ml-auto">Tout effacer</Button>
        </div>
      </Card>

      <div className="space-y-3">
        <Card padding="md">
          <SectionHeader title="Mesures de la construction" description="Valeurs calculées par JSXGraph, jamais estimées." />
          {measurements.length ? (
            <ul className="space-y-0.5">
              {measurements.slice(0, 12).map((m, i) => (
                <li key={`${m}-${i}`} className="font-mono text-[11.5px] text-ink-2">{m}</li>
              ))}
            </ul>
          ) : (
            <p className="text-[12px] text-ink-3">Aucune mesure : placez des points pour commencer.</p>
          )}
        </Card>
        <Card padding="md">
          <SectionHeader title="Outils disponibles" />
          <ul className="space-y-1 text-[11.5px] text-ink-2">
            <li>• <strong>Point, segment, droite</strong> : deux clics.</li>
            <li>• <strong>Cercle</strong> : centre puis point du cercle (rayon et aire mesurés).</li>
            <li>• <strong>Triangle, polygone</strong> : 3 sommets ou plus.</li>
            <li>• <strong>Angle</strong> : trois points, sommet au milieu.</li>
            <li>• <strong>Milieu</strong> : deux points, coordonnées affichées.</li>
            <li>• <strong>Translation</strong> : point unique, vecteur réglable.</li>
          </ul>
          <Field label="Astuce" className="mt-2">
            <p className="text-[11px] leading-relaxed text-ink-3">
              Sur tablette et Apple Pencil, la construction se fait au doigt ou au stylet ; le clic droit et le déplacement
              du repère restent disponibles.
            </p>
          </Field>
        </Card>
        <Card padding="md" className="bg-surface-2">
          <p className="section-title mb-1">Transformations</p>
          <p className="text-[11.5px] leading-relaxed text-ink-3">
            Rotation et homothétie sont appliquées à un point de démonstration et affichées avec le point image,
            pour illustrer concrètement l’effet de la transformation.
          </p>
        </Card>
      </div>
    </div>
  );
}
