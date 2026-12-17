import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { Maximize } from 'lucide-react';

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function WebGLStage({ children, fallback, label }: { children: ReactNode; fallback: ReactNode; label: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [lost, setLost] = useState(false);
  const [active, setActive] = useState(true);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const onLoss = (event: Event) => { event.preventDefault(); setLost(true); };
    node.addEventListener('webglcontextlost', onLoss, true);
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting));
    observer.observe(node);
    return () => { observer.disconnect(); node.removeEventListener('webglcontextlost', onLoss, true); };
  }, []);
  const [error, setError] = useState(false);
  return <div ref={root} className="sx-explore-stage" role="group" aria-label={label} data-in-view={active}>
    {document.fullscreenEnabled && <button className="sx-explore-fullscreen" type="button" aria-label="Plein écran" onClick={() => {
      const action = document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen();
      void action?.then(() => setError(false)).catch(() => setError(true));
    }}><Maximize size={18} aria-hidden="true" /></button>}
    {error && <p className="sx-explore-overlay" role="status">Le plein écran est indisponible.</p>}
    {lost
      ? <div className="sx-explore-fallback">{fallback}<button className="btn btn-soft" type="button" onClick={() => setLost(false)}>Relancer la 3D</button></div>
      : <SceneBoundary fallback={fallback}>{active ? children : <div className="sx-explore-aspect" />}</SceneBoundary>}
  </div>;
}
