import { Globe2, History } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader, Tabs } from '../../shared/components/ui';
import { Badge } from '../../shared/components/Badge';
import { MapPanel } from './MapPanel';
import { HistoryPanel } from './HistoryPanel';

export function AtlasPage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as 'geographie' | 'histoire') || 'geographie';

  function setTab(next: 'geographie' | 'histoire') {
    const p = new URLSearchParams(params);
    p.set('tab', next);
    setParams(p, { replace: true });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Module 11"
        title="STUDYX Atlas"
        description="Carte du monde et frises historiques, disponibles hors ligne après leur premier chargement."
        actions={<Badge tone="primary">Cartes annotées · repères historiques</Badge>}
      />
      <div className="mb-3">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'geographie', label: 'Géographie', icon: <Globe2 size={13} /> },
            { id: 'histoire', label: 'Histoire', icon: <History size={13} /> },
          ]}
        />
      </div>
      {tab === 'geographie' ? <MapPanel /> : <HistoryPanel />}
    </div>
  );
}
