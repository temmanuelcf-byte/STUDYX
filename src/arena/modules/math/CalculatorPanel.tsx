import {store} from '../../../legacy/core/store.js';
import { useMemo, useState } from 'react';
import { Equal, History, RotateCcw } from 'lucide-react';
import { simplify, derivative } from 'mathjs';
import {safeEvaluate,compileExpression} from '../../core/math';
import { Button, Card, SectionHeader, Tabs } from '../../shared/components/ui';
import { Tex } from '../../shared/components/Math';
import { notify } from '../../core/store';

function evaluate(expr:string,scope:Record<string,number>={}){const result=safeEvaluate(expr,scope);if(result===null)throw new Error('Expression invalide ou résultat non fini.');return result;}

interface HistoryEntry {
  expression: string;
  result: string;
  at: number;
}

/**
 * L'historique est annoncé comme « conservé sur cet appareil » : il doit donc
 * survivre à un rechargement. Il reste strictement local (localStorage), sans
 * passer par la base partagée ni par un service distant.
 */
const HISTORY_KEY = 'studyx:calc-history';
const HISTORY_MAX = 30;

function loadHistory(): HistoryEntry[] {
  try {
    const raw = JSON.stringify(store.state.studentOS?.calculatorHistory||[]);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e): e is HistoryEntry =>
        typeof e === 'object' && e !== null &&
        typeof (e as HistoryEntry).expression === 'string' &&
        typeof (e as HistoryEntry).result === 'string' &&
        typeof (e as HistoryEntry).at === 'number')
      .slice(0, HISTORY_MAX);
  } catch {
    return [];
  }
}

function saveHistory(history: HistoryEntry[]): void {
  try {
    store.state.studentOS.calculatorHistory=history.slice(0,HISTORY_MAX);store.save();
  } catch {
    // Quota plein ou mode privé : l'historique reste en mémoire pour la session.
  }
}

const KEYS: Array<{ label: string; insert: string; tone?: 'op' | 'fn' | 'eq'; wide?: boolean; aria?: string }> = [
  // 12 touches de fonction : deux rangées pleines, alignées sur la grille de 4.
  { label: 'sin', insert: 'sin(', tone: 'fn' }, { label: 'cos', insert: 'cos(', tone: 'fn' },
  { label: 'tan', insert: 'tan(', tone: 'fn' }, { label: '√', insert: 'sqrt(', tone: 'fn' },
  { label: 'x²', insert: '^2', tone: 'fn' }, { label: 'xʸ', insert: '^', tone: 'fn' },
  { label: 'ln', insert: 'log(', tone: 'fn' }, { label: 'abs', insert: 'abs(', tone: 'fn' },
  { label: 'π', insert: 'pi', tone: 'fn' }, { label: 'e', insert: 'e', tone: 'fn' },
  { label: 'x', insert: 'x', tone: 'fn' }, { label: 'n!', insert: '!', tone: 'fn' },
  // 16 touches numériques : quatre lignes de quatre, lecture naturelle.
  { label: '7', insert: '7' }, { label: '8', insert: '8' }, { label: '9', insert: '9' }, { label: '÷', insert: '/', tone: 'op' },
  { label: '4', insert: '4' }, { label: '5', insert: '5' }, { label: '6', insert: '6' }, { label: '×', insert: '*', tone: 'op' },
  { label: '1', insert: '1' }, { label: '2', insert: '2' }, { label: '3', insert: '3' }, { label: '−', insert: '-', tone: 'op' },
  { label: '0', insert: '0' }, { label: ',', insert: ',' }, { label: '(', insert: '(' }, { label: '+', insert: '+', tone: 'op' },
  // Dernière ligne : trois touches larges.
  { label: ')', insert: ')' }, { label: '.', insert: '.' },
  { label: '⌫', insert: 'BACKSPACE', tone: 'op', wide: true, aria: 'Effacer le dernier caractère' },
];

export function CalculatorPanel() {
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [angle, setAngle] = useState<'rad' | 'deg'>('rad');
  const [mode, setMode] = useState<'calcul' | 'symbolique' | 'equation'>('calcul');
  const [symbolExpr, setSymbolExpr] = useState('(x^2 - 4*x + 3)/(x - 1)');
  const [varName, setVarName] = useState('x');
  const [equation, setEquation] = useState('2x + 3 = 11');
  const [equationSolution, setEquationSolution] = useState<string[] | null>(null);

  function insert(value: string) {
    if (value === 'BACKSPACE') {
      setExpression((e) => e.slice(0, -1));
      return;
    }
    setExpression((e) => e + value);
    setError(null);
  }

  function compute() {
    if (!expression.trim()) return;
    try {
      const scope: Record<string, number> = {};
      let cleaned = expression;
      if (angle === 'deg') {
        cleaned = cleaned
          .replace(/sin\(([^)]+)\)/g, (_m, a) => `sin((${a}) * pi / 180)`)
          .replace(/cos\(([^)]+)\)/g, (_m, a) => `cos((${a}) * pi / 180)`)
          .replace(/tan\(([^)]+)\)/g, (_m, a) => `tan((${a}) * pi / 180)`);
      }
      const value = safeEvaluate(cleaned, scope);
      if (value === null || value === undefined) throw new Error('Résultat indéfini');
      let display: string;
      if (typeof value === 'number') {
        // fractions remarquables
        const rounded = Math.round(value * 1e10) / 1e10;
        display = Number.isInteger(rounded) ? String(rounded) : String(rounded);
        const frac = toFraction(rounded);
        if (frac) display = `${display}  (= ${frac})`;
      } else {
        display = String(value);
      }
      setResult(display);
      setError(null);
      setHistory((h) => {
        const next = [{ expression, result: display, at: Date.now() }, ...h].slice(0, HISTORY_MAX);
        saveHistory(next);
        return next;
      });
    } catch (err) {
      setResult(null);
      setError((err as Error).message);
    }
  }

  function simplifyExpression() {
    try {
      const validated=compileExpression(symbolExpr);if(!validated.ok)throw new Error(validated.error);
      if(!/^[a-zA-Z][a-zA-Z0-9_]{0,15}$/.test(varName))throw new Error('Variable invalide.');
      const simplified = simplify(symbolExpr);
      const d = derivative(symbolExpr, varName);
      setEquationSolution([
        `Simplification : ${simplified.toString()}`,
        `Dérivée par rapport à ${varName} : ${simplify(d).toString()}`,
      ]);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
      setEquationSolution(null);
    }
  }

  function solveEquation() {
    // Résolution algébrique déterministe (linéaire et quadratique uniquement).
    const [lhs, rhs] = equation.split('=');
    if (!lhs || !rhs) {
      setError('Format attendu : expression = expression');
      return;
    }
    try {
      if(!compileExpression(lhs).ok||!compileExpression(rhs).ok)throw new Error('Expression invalide.');
      const third=simplify(derivative(derivative(derivative(simplify(`(${lhs})-(${rhs})`),'x'),'x'),'x')).toString();
      if(third!=='0')throw new Error('La résolution est disponible pour les équations de degré 1 ou 2.');
      const f = (x: number) => (evaluate(lhs, { x }) as number) - (evaluate(rhs, { x }) as number);
      const f0 = f(0);
      const f1 = f(1);
      const f2 = f(2);
      const a = (f2 - 2 * f1 + f0) / 2; // coefficient quadratique
      const b = f1 - f0 - a; // coefficient linéaire
      const c = f0;
      if (Math.abs(a) < 1e-12) {
        if (Math.abs(b) < 1e-12) {
          setEquationSolution([Math.abs(c) < 1e-12 ? 'Toute valeur de x est solution.' : 'Aucune solution.']);
          return;
        }
        setEquationSolution([`x = ${round(-c / b)}`]);
        return;
      }
      const delta = b * b - 4 * a * c;
      if (delta < 0) setEquationSolution([`Δ = ${round(delta)} < 0 : aucune solution réelle.`]);
      else if (Math.abs(delta) < 1e-12) setEquationSolution([`Δ = 0 : solution double x = ${round(-b / (2 * a))}`]);
      else {
        const r = Math.sqrt(delta);
        setEquationSolution([
          `Δ = ${round(delta)}`,
          `x₁ = ${round((-b - r) / (2 * a))}`,
          `x₂ = ${round((-b + r) / (2 * a))}`,
        ]);
      }
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const preview = useMemo(() => {
    if (!expression.trim()) return null;
    try {
      const value = evaluate(expression, {}) as unknown;
      return typeof value === 'number' ? round(value) : null;
    } catch {
      return null;
    }
  }, [expression]);

  return (
    <div className="grid gap-3 lg:grid-cols-[1.15fr_1fr]">
      <Card padding="md">
        <div className="mb-2 flex items-center justify-between">
          <Tabs
            value={mode}
            onChange={setMode}
            size="sm"
            tabs={[
              { id: 'calcul', label: 'Calcul' },
              { id: 'symbolique', label: 'Symbolique' },
              { id: 'equation', label: 'Équations' },
            ]}
          />
          <div className="flex gap-1">
            <Button size="sm" variant={angle === 'rad' ? 'soft' : 'ghost'} onClick={() => setAngle('rad')}>rad</Button>
            <Button size="sm" variant={angle === 'deg' ? 'soft' : 'ghost'} onClick={() => setAngle('deg')}>deg</Button>
          </div>
        </div>

        {mode === 'calcul' && (
          <>
            <div className="rounded-[11px] border border-line bg-surface-2 px-3 py-2.5">
              <input
                className="w-full bg-transparent text-right text-[19px] font-medium tabular-nums outline-none"
                value={expression}
                onChange={(e) => setExpression(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && compute()}
                placeholder="0"
                aria-label="Expression mathématique"
                inputMode="text"
              />
              <p className="mt-0.5 text-right text-[12px] text-ink-3">
                {result ?? (preview !== null ? `aperçu : ${preview}` : 'Entrée pour calculer')}
              </p>
            </div>
            {error && <p className="mt-1 text-[11.5px] text-danger">{error}</p>}
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {KEYS.map((key) => (
                <button
                  key={key.label}
                  onClick={() => insert(key.insert)}
                  aria-label={key.aria ?? key.label}
                  className={
                    (key.tone === 'op'
                      ? 'bg-primary-soft font-medium text-primary-ink hover:brightness-95 active:brightness-90'
                      : key.tone === 'fn'
                        ? 'bg-surface-2 text-ink-2 hover:bg-surface-3'
                        : 'border border-line bg-surface hover:bg-surface-2') +
                    ' h-10 rounded-[9px] text-[13.5px] transition-colors' +
                    (key.wide ? ' col-span-2' : '')
                  }
                >
                  {key.label}
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-1.5">
              <Button variant="primary" icon={<Equal size={14} />} onClick={compute} className="flex-1">
                Calculer
              </Button>
              <Button
                variant="outline"
                icon={<RotateCcw size={14} />}
                onClick={() => { setExpression(''); setResult(null); setError(null); }}
              >
                Tout effacer
              </Button>
            </div>
          </>
        )}

        {mode === 'symbolique' && (
          <div className="space-y-2">
            <label className="label" htmlFor="symbol-input">Expression à simplifier / dériver</label>
            <input id="symbol-input" className="input font-mono" value={symbolExpr} onChange={(e) => setSymbolExpr(e.target.value)} />
            <div className="flex items-center gap-1.5">
              <label className="label mb-0" htmlFor="var-input">Variable</label>
              <input id="var-input" className="input w-16" value={varName} onChange={(e) => setVarName(e.target.value.slice(0, 1) || 'x')} />
              <Button variant="primary" onClick={simplifyExpression}>Simplifier et dériver</Button>
            </div>
            {equationSolution && (
              <div className="space-y-1 rounded-[10px] border border-line bg-surface-2 px-3 py-2">
                {equationSolution.map((line) => (
                  <p key={line} className="font-mono text-[12.5px] text-ink-2">{line}</p>
                ))}
              </div>
            )}
            {error && <p className="text-[11.5px] text-danger">{error}</p>}
            <p className="text-[10.5px] leading-relaxed text-ink-3">
              Calcul symbolique fourni par Math.js (licence Apache-2.0). Les expressions sont analysées puis compilées :
              aucun <code>eval</code> n’est utilisé.
            </p>
          </div>
        )}

        {mode === 'equation' && (
          <div className="space-y-2">
            <label className="label" htmlFor="eq-input">Équation en x (linéaire ou du second degré)</label>
            <input id="eq-input" className="input font-mono" value={equation} onChange={(e) => setEquation(e.target.value)} />
            <Button variant="primary" onClick={solveEquation}>Résoudre</Button>
            {equationSolution && (
              <div className="space-y-1 rounded-[10px] border border-line bg-surface-2 px-3 py-2">
                {equationSolution.map((line) => (
                  <p key={line} className="font-mono text-[12.5px] text-ink-2">{line}</p>
                ))}
              </div>
            )}
            {error && <p className="text-[11.5px] text-danger">{error}</p>}
            <p className="text-[10.5px] text-ink-3">
              Résolution déterministe limitée aux équations polynomiales de degré ≤ 2. Les autres cas affichent un message explicite.
            </p>
          </div>
        )}
      </Card>

      <Card padding="md">
        <SectionHeader title="Historique des calculs" icon={<History size={15} />} description="30 derniers calculs, conservés sur cet appareil." />
        {history.length ? (
          <ul className="space-y-1">
            {history.map((entry, i) => (
              <li key={`${entry.at}-${i}`}>
                <button
                  onClick={() => { setExpression(entry.expression); setResult(entry.result); }}
                  className="w-full rounded-lg px-2 py-1.5 text-left hover:bg-surface-2"
                >
                  <p className="truncate font-mono text-[12px] text-ink-2">{entry.expression}</p>
                  <p className="truncate text-[11.5px] text-ink-3">= {entry.result}</p>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[12px] text-ink-3">Aucun calcul pour l’instant.</p>
        )}
        <div className="mt-2 rounded-lg bg-surface-2 px-2.5 py-1.5">
          <p className="section-title mb-1">Aperçu LaTeX</p>
          <Tex>{'\\sqrt{a^2+b^2} \\quad \\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}'}</Tex>
        </div>
        <Button
          size="sm"
          variant="ghost"
          className="mt-2"
          onClick={() => { setHistory([]); saveHistory([]); notify('Historique effacé', { tone: 'success' }); }}
        >
          Effacer l’historique
        </Button>
      </Card>
    </div>
  );
}

function round(n: number): string {
  const r = Math.round(n * 1e6) / 1e6;
  return Number.isInteger(r) ? String(r) : String(r);
}

function toFraction(value: number): string | null {
  if (!Number.isFinite(value) || Number.isInteger(value)) return null;
  const sign = value < 0 ? -1 : 1;
  let x = Math.abs(value);
  let a = 1;
  let b = 1;
  let best = { a: 1, b: 1, err: Math.abs(x - 1) };
  for (b = 1; b <= 64; b++) {
    a = Math.round(x * b);
    const err = Math.abs(x - a / b);
    if (err < best.err) best = { a, b, err };
    if (err < 1e-9) break;
  }
  if (best.err > 1e-4) return null;
  return `${sign * best.a}/${best.b}`;
}
