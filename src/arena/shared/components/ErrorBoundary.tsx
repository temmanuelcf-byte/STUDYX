import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './ui';

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode; label?: string }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[studyx] erreur de rendu', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="mx-auto my-10 max-w-md rounded-[14px] border border-line bg-surface p-5 text-center shadow-sm">
          <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-xl bg-danger-soft text-danger">
            <AlertTriangle size={18} />
          </div>
          <h2 className="text-[15px] font-semibold">Ce module n’a pas pu s’afficher</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-3">
            {this.props.label ? `Module ${this.props.label}. ` : ''}
            Vos données locales ne sont pas affectées. Le détail technique est disponible dans la console.
          </p>
          <p className="mt-2 rounded-lg bg-surface-2 px-2 py-1.5 font-mono text-[11px] text-ink-3">
            {this.state.error.message}
          </p>
          <div className="mt-3 flex justify-center gap-2">
            <Button variant="outline" icon={<RotateCcw size={14} />} onClick={() => this.setState({ error: null })}>
              Réessayer
            </Button>
            <Button variant="primary" onClick={() => window.location.assign('/')}>
              Retour à l’accueil
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
