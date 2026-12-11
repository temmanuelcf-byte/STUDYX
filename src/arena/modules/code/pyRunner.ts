import {SandboxWorker} from './sandboxWorker';
/**
 * Façade de communication avec le worker Pyodide.
 * Aucune exécution de code n'a lieu sur le thread principal.
 */
export interface PyMessage {
  type: string;
  text?: string;
  message?: string;
  ok?: boolean;
  durationMs?: number;
  timedOut?: boolean;
  version?: string;
}

export class PyRunner {
  private worker: SandboxWorker | null = null;
  private deadline: ReturnType<typeof setTimeout>|null=null;
  private clearDeadline(){if(this.deadline)clearTimeout(this.deadline);this.deadline=null;}
  private listeners = new Set<(message: PyMessage) => void>();

  ensureWorker(): SandboxWorker {
    if (!this.worker) {
      this.worker = new SandboxWorker();
      this.worker.onmessage = (event: {data:PyMessage}) => {
        if(['done','error','init-error'].includes(event.data.type))this.clearDeadline();
        for (const listener of this.listeners) listener(event.data);
      };
      this.worker.onerror = (event) => {
        this.clearDeadline();
        for (const listener of this.listeners) {
          listener({ type: 'init-error', message: event.message || 'Erreur du worker Python' });
        }
      };
    }
    return this.worker;
  }

  onMessage(listener: (message: PyMessage) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  init(): void {
    this.ensureWorker().postMessage({ type: 'init' });
  }

  run(code: string, files: Array<{ name: string; content: string }> = [], timeoutMs = 5000, inputs:string[]=[]): void {
    this.clearDeadline();
    this.ensureWorker().postMessage({ type: 'run', code, files, timeoutMs,inputs });
    this.deadline=setTimeout(()=>{this.worker?.terminate();this.worker=null;this.clearDeadline();for(const fn of this.listeners){fn({type:'stderr',text:'Limite de temps atteinte. Python a été interrompu.'});fn({type:'done',ok:false,timedOut:true});}},Math.max(100,timeoutMs));
  }

  sendInput(value: string): void {
    this.worker?.postMessage({ type: 'input', value });
  }

  stop(): void {
    this.clearDeadline();
    // Terminer le worker est la seule façon fiable d'interrompre du Python synchrone.
    this.worker?.terminate();
    this.worker = null;
    for (const listener of this.listeners) {
      listener({ type: 'stderr', text: 'Exécution interrompue par l’utilisateur.' });
      listener({ type: 'done', ok: false });
    }
  }

  dispose(): void {
    this.clearDeadline();
    this.worker?.terminate();
    this.worker = null;
    this.listeners.clear();
  }
}

let shared: PyRunner | null = null;

export function getPyRunner(): PyRunner {
  if (!shared) shared = new PyRunner();
  return shared;
}
