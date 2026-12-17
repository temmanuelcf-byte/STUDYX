import { Globe2, History, Map } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader, Tabs } from '../../shared/components/ui';
import { MapPanel } from './MapPanel';
import { HistoryPanel } from './HistoryPanel';

const GlobePanel = lazy(() => import('./GlobePanel'));
type AtlasTab = 'geographie' | 'globe' | 'histoire';

export function AtlasPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const tab = requested === 'globe' || requested === 'histoire' ? requested : 'geographie';

  function setTab(next: AtlasTab) {
    const p = new URLSearchParams(params);
    p.set('tab', next);
    setParams(p, { replace: true });
  }

  return (
    <div>
      <PageHeader
        title="STUDYX Atlas"
        description="Explore le globe, annote la carte du monde ou retrouve tes repères historiques."
      />
      <div className="mb-3">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'geographie', label: 'Carte', icon: <Map size={13} /> },
            { id: 'globe', label: 'Globe', icon: <Globe2 size={13} /> },
            { id: 'histoire', label: 'Histoire', icon: <History size={13} /> },
          ]}
        />
      </div>
      {tab === 'geographie' && <MapPanel />}
      {tab === 'globe' && <Suspense fallback={<p role="status">Chargement du globe…</p>}><GlobePanel /></Suspense>}
      {tab === 'histoire' && <HistoryPanel />}
    </div>
  );
}
