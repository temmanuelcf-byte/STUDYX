import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Trash2, ZoomIn, ZoomOut, Crosshair, Table2 } from 'lucide-react';
import JXG from 'jsxgraph';
import { compileExpression, expressionVariables } from '../../core/math';
import { Button, Card, Field, Input, SectionHeader } from '../../shared/components/ui';
import { Badge } from '../../shared/components/Badge';

interface FunctionEntry {
  id: string;
  expression: string;
  color: string;
  visible: boolean;
  params: Record<string, number>;
}

const COLORS = ['#5b8dd6', '#2f9e6e', '#c98a1f', '#cf5252', '#7b6cd0', '#0f766e'];

export function GraphPanel() {
  const boardRef = useRef<HTMLDivElement>(null);
  const boardInstance = useRef<JXG.Board | null>(null);
  const functionElements = useRef<Record<string, JXG.GeometryElement[]>>({});
  const [functions, setFunctions] = useState<FunctionEntry[]>([
    { id: 'f1', expression: 'x^2 - 4*x + 3', color: COLORS[0], visible: true, params: {} },
  ]);
  const [draft, setDraft] = useState('1/x');
  const [showTable, setShowTable] = useState(false);
  const [intersections, setIntersections] = useState<string[]>([]);

  useEffect(() => {
    if (!boardRef.current || boardInstance.current) return;
    const board = JXG.JSXGraph.initBoard(boardRef.current, {
      boundingbox: [-8, 8, 8, -6],
      axis: true,
      grid: true,
      showNavigation: false,
      showCopyright: false,
      resize: { enabled: false, throttle: 100 },
      pan: { needTwoFingers: false, enabled: true },
      zoom: { wheel: true, needShift: false },
      defaultAxes: {
        x: { strokeColor: 'var(--ink-3)', strokeWidth: 1 },
        y: { strokeColor: 'var(--ink-3)', strokeWidth: 1 },
      },
    });
    boardInstance.current = board;
    return () => {
      try {
        JXG.JSXGraph.freeBoard(board);
      } catch {
        /* le conteneur a déjà été démonté */
      }
      boardInstance.current = null;
      functionElements.current = {};
    };
  }, []);

  useEffect(() => {
    const board = boardInstance.current;
    if (!board) return;
    // Nettoyage des courbes précédentes
    for (const elements of Object.values(functionElements.current)) {
      elements.forEach((el) => {
        try {
          board.removeObject(el);
        } catch {
          /* déjà retiré */
        }
      });
    }
    functionElements.current = {};

    for (const fn of functions) {
      if (!fn.visible) continue;
      const compiled = compileExpression(fn.expression);
      if (!compiled.ok || !compiled.evaluate) continue;
      const evaluate = compiled.evaluate;
      const created: JXG.GeometryElement[] = [];
      try {
        const curve = board.create(
          'functiongraph',
          [
            (x: number) => {
              try {
                const value = evaluate({ x, ...fn.params });
                return Number.isFinite(value) ? value : NaN;
              } catch {
                return NaN;
              }
            },
            -40,
            40,
          ],
          { strokeColor: fn.color, strokeWidth: 2.2, highlight: false, name: fn.expression, withLabel: false },
        );
        created.push(curve);
      } catch {
        /* expression invalide : ignorée */
      }
      functionElements.current[fn.id] = created;
    }
    board.update();
  }, [functions]);

  const variables = useMemo(() => {
    const set = new Set<string>();
    for (const fn of functions) {
      for (const v of expressionVariables(fn.expression)) set.add(v);
    }
    return [...set].filter((v) => v !== 'x');
  }, [functions]);

  function addFunction() {
    const compiled = compileExpression(draft);
    if (!compiled.ok) {
      setIntersections([`Expression invalide : ${compiled.error}`]);
      return;
    }
    const params: Record<string, number> = {};
    for (const variable of compiled.variables) params[variable] = 1;
    setFunctions((prev) => [
      ...prev,
      { id: `f${Date.now()}`, expression: draft, color: COLORS[prev.length % COLORS.length], visible: true, params },
    ]);
    setDraft('');
    setIntersections([]);
  }

  function findRoots(fn: FunctionEntry): string[] {
    const compiled = compileExpression(fn.expression);
    if (!compiled.ok || !compiled.evaluate) return [];
    const f = (x: number) => compiled.evaluate?.({ x, ...fn.params }) ?? NaN;
    const roots: number[] = [];
    let previousX = -20;
    let previousY = f(previousX);
    for (let x = -20 + 0.05; x <= 20; x += 0.05) {
      const y = f(x);
      if (Number.isFinite(previousY) && Number.isFinite(y)) {
        if (Math.abs(y) < 1e-4) roots.push(Number(x.toFixed(3)));
        else if (previousY * y < 0) {
          // dichotomie
          let a = previousX;
          let b = x;
          for (let i = 0; i < 40; i++) {
            const mid = (a + b) / 2;
            if (f(a) * f(mid) <= 0) b = mid;
            else a = mid;
          }
          roots.push(Number(((a + b) / 2).toFixed(3)));
        }
      }
      previousX = x;
      previousY = y;
    }
    return [...new Set(roots)].slice(0, 8).map((r) => String(r));
  }

  function findIntersections() {
    if (functions.length < 2) {
      setIntersections(['Ajoutez au moins deux fonctions pour chercher des intersections.']);
      return;
    }
    const [a, b] = functions;
    const ca = compileExpression(a.expression);
    const cb = compileExpression(b.expression);
    if (!ca.evaluate || !cb.evaluate) {
      setIntersections(['Expressions invalides.']);
      return;
    }
    const fa = (x: number) => ca.evaluate?.({ x, ...a.params }) ?? NaN;
    const fb = (x: number) => cb.evaluate?.({ x, ...b.params }) ?? NaN;
    const points: string[] = [];
    let prevX = -20;
    let prevD = fa(prevX) - fb(prevX);
    for (let x = -20 + 0.05; x <= 20; x += 0.05) {
      const d = fa(x) - fb(x);
      if (Number.isFinite(prevD) && Number.isFinite(d) && prevD * d < 0) {
        let lo = prevX;
        let hi = x;
        for (let i = 0; i < 50; i++) {
          const mid = (lo + hi) / 2;
          if ((fa(lo) - fb(lo)) * (fa(mid) - fb(mid)) <= 0) hi = mid;
          else lo = mid;
        }
        const xm = (lo + hi) / 2;
        points.push(`x ≈ ${xm.toFixed(3)} ; y ≈ ${fa(xm).toFixed(3)}`);
      }
      prevX = x;
      prevD = d;
    }
    setIntersections(points.length ? points : ['Aucune intersection détectée sur [-20 ; 20].']);
  }

  const tableRows = useMemo(() => {
    const fn = functions[0];
    if (!fn) return [];
    const compiled = compileExpression(fn.expression);
    if (!compiled.evaluate) return [];
    return Array.from({ length: 13 }, (_, i) => {
      const x = -6 + i;
      const value = compiled.evaluate?.({ x, ...fn.params }) ?? NaN;
      return { x, y: Number.isFinite(value) ? Number(value.toFixed(4)) : null };
    });
  }, [functions]);

  return (
    <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
      <Card padding="md">
        <SectionHeader title="Représentation graphique" description="Plusieurs fonctions, zoom molette, déplacement par glisser." />
        <div ref={boardRef} className="h-[420px] w-full overflow-hidden rounded-[11px] border border-line bg-surface" />
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Button size="sm" variant="outline" icon={<ZoomIn size={13} />} onClick={() => boardInstance.current?.zoomIn()} >Zoom</Button>
          <Button size="sm" variant="outline" icon={<ZoomOut size={13} />} onClick={() => boardInstance.current?.zoomOut()}>Dézoom</Button>
          <Button size="sm" variant="outline" icon={<Crosshair size={13} />} onClick={() => boardInstance.current?.setBoundingBox([-8, 8, 8, -6])}>Recentrer</Button>
          <Button size="sm" variant="outline" icon={<Table2 size={13} />} onClick={() => setShowTable((v) => !v)}>Tableau de valeurs</Button>
          <Button size="sm" variant="soft" onClick={findIntersections}>Intersections</Button>
          <Button size="sm" variant="ghost" onClick={() => {
            const fn = functions[0];
            if (!fn) return;
            setIntersections(findRoots(fn).map((r) => `racine : x ≈ ${r}`));
          }}>Racines (1ʳᵉ fonction)</Button>
        </div>
        {intersections.length > 0 && (
          <div className="mt-2 rounded-[10px] border border-line bg-surface-2 px-3 py-2">
            <p className="section-title mb-1">Résultats numériques</p>
            <ul className="space-y-0.5">
              {intersections.map((line) => <li key={line} className="font-mono text-[11.5px] text-ink-2">{line}</li>)}
            </ul>
            <p className="mt-1 text-[10.5px] text-ink-3">Méthode : balayage puis dichotomie sur l’intervalle [-20 ; 20].</p>
          </div>
        )}
      </Card>

      <div className="space-y-3">
        <Card padding="md">
          <SectionHeader title="Fonctions" description="Syntaxe Math.js : x^2, sqrt(x), sin(x), exp(x)…" />
          <div className="space-y-2">
            {functions.map((fn) => {
              const compiled = compileExpression(fn.expression);
              return (
                <div key={fn.id} className="rounded-[10px] border border-line p-2">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: fn.color }} />
                    <input
                      className="min-w-0 flex-1 bg-transparent font-mono text-[12.5px] outline-none"
                      value={fn.expression}
                      onChange={(e) => setFunctions((prev) => prev.map((f) => (f.id === fn.id ? { ...f, expression: e.target.value } : f)))}
                      aria-label="Expression de la fonction"
                    />
                    <button
                      onClick={() => setFunctions((prev) => prev.filter((f) => f.id !== fn.id))}
                      className="text-ink-3 hover:text-danger"
                      aria-label="Supprimer la fonction"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                  {!compiled.ok && <p className="mt-0.5 text-[10.5px] text-danger">{compiled.error}</p>}
                  {Object.keys(fn.params).length > 0 && (
                    <div className="mt-1 space-y-0.5">
                      {Object.entries(fn.params).map(([name, value]) => (
                        <label key={name} className="flex items-center gap-2 text-[11px]">
                          <span className="w-4 font-mono text-ink-3">{name}</span>
                          <input
                            type="range"
                            min={-5}
                            max={5}
                            step={0.1}
                            value={value}
                            onChange={(e) =>
                              setFunctions((prev) =>
                                prev.map((f) => (f.id === fn.id ? { ...f, params: { ...f.params, [name]: Number(e.target.value) } } : f)),
                              )
                            }
                            className="flex-1"
                            aria-label={`Paramètre ${name}`}
                          />
                          <span className="w-8 text-right tabular-nums text-ink-2">{value.toFixed(1)}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-1.5">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addFunction()}
              placeholder="Nouvelle fonction…"
              className="font-mono"
              aria-label="Nouvelle fonction"
            />
            <Button size="sm" variant="primary" icon={<Plus size={13} />} onClick={addFunction} aria-label="Ajouter la fonction" />
          </div>
          {variables.length > 0 && (
            <p className="mt-1.5 text-[10.5px] text-ink-3">
              Paramètres détectés : {variables.map((v) => <Badge key={v} className="mr-1">{v}</Badge>)}
            </p>
          )}
        </Card>

        {showTable && (
          <Card padding="md">
            <SectionHeader title="Tableau de valeurs" description={`Fonction : ${functions[0]?.expression ?? '—'}`} />
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-[11.5px]">
                <thead className="text-ink-3">
                  <tr><th className="text-left font-medium">x</th><th className="text-right font-medium">f(x)</th></tr>
                </thead>
                <tbody>
                  {tableRows.map((row) => (
                    <tr key={row.x} className="border-t border-line">
                      <td className="py-0.5 tabular-nums">{row.x}</td>
                      <td className="py-0.5 text-right tabular-nums">{row.y ?? 'non défini'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        <Card padding="md" className="bg-surface-2">
          <p className="section-title mb-1">Coordonnées interactives</p>
          <p className="text-[11.5px] leading-relaxed text-ink-3">
            Glissez le repère pour vous déplacer, utilisez la molette pour zoomer. Les coordonnées des points du repère
            sont affichées par JSXGraph au survol des axes.
          </p>
        </Card>
      </div>
    </div>
  );
}
