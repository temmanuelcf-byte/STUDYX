/**
 * Analyse déterministe des expressions mathématiques — AUCUN eval().
 * Les expressions sont canonisées puis évaluées par Math.js (parse + compile).
 */
import { parse, compile } from 'mathjs';

export interface CompileResult {
  ok: boolean;
  error?: string;
  evaluate?: (scope: Record<string, number>) => number;
  /** Variables libres détectées (curseurs de paramètres). */
  variables: string[];
}

const FORBIDDEN = /\b(import|require|eval|Function|document|window|fetch|globalThis|process)\b/i;

export function compileExpression(expression: string): CompileResult {
  const cleaned = expression.trim();
  if (!cleaned) return { ok: false, error: 'Expression vide.', variables: [] };
  if (cleaned.length > 240) return { ok: false, error: 'Expression trop longue (240 caractères max).', variables: [] };
  if (FORBIDDEN.test(cleaned)) return { ok: false, error: 'Identifiant non autorisé.', variables: [] };
  try {
    const node = parse(cleaned);
    let nodes=0;
    const functions=new Set(['sin','cos','tan','asin','acos','atan','atan2','sinh','cosh','tanh','sqrt','cbrt','abs','log','log10','log2','exp','floor','ceil','round','min','max','sign','pow','nthRoot']);
    node.traverse((n:any)=>{
      if(++nodes>80)throw new Error('Expression trop complexe.');
      if(!['ConstantNode','OperatorNode','SymbolNode','ParenthesisNode','FunctionNode'].includes(n.type))throw new Error('Utilise une expression numérique simple, sans liste ni affectation.');
      if(n.type==='FunctionNode'&&!functions.has(n.fn?.name))throw new Error('Cette fonction n’est pas disponible.');
      if(n.type==='ConstantNode'&&typeof n.value==='number'&&Math.abs(n.value)>1e12)throw new Error('Nombre trop grand.');
      if(n.type==='OperatorNode'&&n.op==='!'&&n.args?.[0]?.value>170)throw new Error('Factorielle trop grande.');
    });
    const code = compile(cleaned);
    const symbols = new Set<string>();
    node.traverse((n: { type?: string; name?: string }) => {
      if (n.type === 'SymbolNode' && typeof n.name === 'string') {
        if (!['x', 'y', 't'].includes(n.name)) symbols.add(n.name);
      }
    });
    return {
      ok: true,
      variables: [...symbols].filter((v) => !['pi', 'e', 'i', 'Infinity', 'tau'].includes(v)),
      evaluate: (scope) => {
        const value = code.evaluate(scope) as unknown;
        return typeof value === 'number' ? value : Number(value);
      },
    };
  } catch (err) {
    return { ok: false, error: (err as Error).message, variables: [] };
  }
}

/** Évalue en refusant toute valeur non finie. */
export function safeEvaluate(expression: string, scope: Record<string, number>): number | null {
  const compiled = compileExpression(expression);
  if (!compiled.ok || !compiled.evaluate) return null;
  try {
    const value = compiled.evaluate(scope);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export function expressionVariables(expression: string): string[] {
  return compileExpression(expression).variables;
}
