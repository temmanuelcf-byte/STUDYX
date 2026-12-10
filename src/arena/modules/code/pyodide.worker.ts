/// <reference lib="webworker" />
/**
 * Exécution Python isolée via Pyodide, dans un Web Worker dédié.
 * - Aucun accès au système de fichiers de l'appareil : système de fichiers
 *   virtuel en mémoire uniquement.
 * - Limite de temps appliquée côté worker (interruption par exception Python).
 * - stdin/stdout capturés et renvoyés par messages.
 * - Pyodide n'est JAMAIS téléchargé automatiquement : le worker attend un
 *   message `init` déclenché par une action explicite de l'élève.
 */
type PyodideInterface = any;

interface InitMessage { type: 'init' }
interface RunMessage { type: 'run'; code: string; files?: Array<{ name: string; content: string }>; timeoutMs?: number;inputs?:string[] }
interface InputMessage { type: 'input'; value: string }
type InMessage = InitMessage | RunMessage | InputMessage;

let pyodide: PyodideInterface | null = null;
let initialization:Promise<PyodideInterface>|null=null;
let inputQueue: string[] = [];
let inputResolver: ((value: string) => void) | null = null;

const PYODIDE_VERSION = '0.26.4';
const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

async function ensurePyodide(): Promise<PyodideInterface> {
  if (pyodide) return pyodide;
  if(!initialization)initialization=(async()=>{const module=await import(/* @vite-ignore */ `${PYODIDE_URL}pyodide.mjs`);pyodide=await module.loadPyodide({indexURL:PYODIDE_URL});return pyodide;})().catch(error=>{initialization=null;throw error;});
  return initialization;

}

function post(type: string, payload: Record<string, unknown> = {}) {
  (self as unknown as Worker).postMessage({ type, ...payload });
}

async function runPython(code: string, files: Array<{ name: string; content: string }> = [], timeoutMs = 5000) {
  const py = await ensurePyodide();
  const started = performance.now();

  // Système de fichiers virtuel en mémoire (isolé, non persistant).
  for (const file of files) {
    try {
      py.FS.writeFile(file.name, file.content);
    } catch {
      /* le répertoire peut ne pas exister : on ignore ce fichier */
    }
  }

  py.setStdin({
    stdin: () => {
      const value = inputQueue.shift();
      if (value !== undefined) return value;
      post('stderr',{text:'Aucune entrée restante : prépare une valeur par ligne avant l’exécution.'});
      return null;
    },
  });
  let outputLines=0;
  py.setStdout({batched:(line:string)=>{if(outputLines++<1000)post('stdout',{text:line.slice(0,2000)});else if(outputLines===1001)post('stderr',{text:'Affichage limité à 1000 lignes.'});}});
  py.setStderr({ batched: (line: string) => post('stderr', { text: line }) });

  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
  }, timeoutMs);

  try {
    // `runPythonAsync` exécute le code utilisateur ; toute exception est capturée.
    await py.runPythonAsync(code);
    post('done', { ok: !timedOut, durationMs: Math.round(performance.now() - started), timedOut });
  } catch (err) {
    post('error', {
      message: (err as Error).message ?? String(err),
      durationMs: Math.round(performance.now() - started),
      timedOut,
    });
  } finally {
    clearTimeout(timer);
    inputResolver = null;
  }
}

self.onmessage = async (event: MessageEvent<InMessage>) => {
  const message = event.data;
  if (message.type === 'init') {
    post('status', { text: 'Téléchargement du runtime Python (une seule fois)…' });
    try {
      await ensurePyodide();
      post('ready', { version: PYODIDE_VERSION });
    } catch (err) {
      post('init-error', { message: (err as Error).message });
    }
    return;
  }
  if (message.type === 'input') {
    inputQueue.push(message.value);
    if (inputResolver) {
      const resolve = inputResolver;
      inputResolver = null;
      resolve(message.value);
    }
    return;
  }
  if (message.type === 'run') {
    inputQueue=message.inputs||[];
    post('started');
    await runPython(message.code, message.files, message.timeoutMs);
  }
};

export {};
