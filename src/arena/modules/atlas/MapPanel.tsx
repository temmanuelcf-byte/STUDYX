import {recordAttempt} from '../../core/services/attemptService';
import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Locate, MapPin, Plus, Trash2, Upload, Ruler, X } from 'lucide-react';
import { Badge } from '../../shared/components/Badge';
import { Button, Card, EmptyState, Field, Input, SectionHeader, Select, useConfirm } from '../../shared/components/ui';
import { getDB } from '../../core/database/db';
import { uid } from '../../core/ids';
import type { AnnotatedMap, MapMarker } from '../../core/types';
import { useLiveQuery } from '../../shared/hooks/useLiveQuery';
import { notify } from '../../core/store';

/** Quelques repères de référence — données factuelles stables (capitales). */
const CAPITAL_QUIZ = [
  { country: 'France', capital: 'Paris', lat: 48.86, lng: 2.35 },
  { country: 'Espagne', capital: 'Madrid', lat: 40.42, lng: -3.70 },
  { country: 'Allemagne', capital: 'Berlin', lat: 52.52, lng: 13.40 },
  { country: 'Italie', capital: 'Rome', lat: 41.90, lng: 12.50 },
  { country: 'Royaume-Uni', capital: 'Londres', lat: 51.51, lng: -0.13 },
  { country: 'Chine', capital: 'Pékin', lat: 39.90, lng: 116.40 },
  { country: 'Japon', capital: 'Tokyo', lat: 35.68, lng: 139.69 },
  { country: 'États-Unis', capital: 'Washington', lat: 38.91, lng: -77.04 },
  { country: 'Brésil', capital: 'Brasília', lat: -15.79, lng: -47.88 },
  { country: 'Égypte', capital: 'Le Caire', lat: 30.04, lng: 31.24 },
  { country: 'Maroc', capital: 'Rabat', lat: 34.02, lng: -6.84 },
  { country: 'Australie', capital: 'Canberra', lat: -35.28, lng: 149.13 },
];

type Layer = 'vectoriel' | 'relief' | 'vierge';

export function MapPanel() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const geoLayer = useRef<L.GeoJSON | null>(null);
  const markerLayer = useRef<L.LayerGroup | null>(null);
  const measureLayer = useRef<L.LayerGroup | null>(null);
  const [layer, setLayer] = useState<Layer>('vectoriel');
  const [measureMode, setMeasureMode] = useState(false);
  const [measurePoints, setMeasurePoints] = useState<L.LatLng[]>([]);
  const [selectedMapId, setSelectedMapId] = useState<string>('');
  const [newMarker, setNewMarker] = useState({ name: '', note: '', lat: '', lng: '' });
  const [geojsonName, setGeojsonName] = useState<string | null>(null);
  const [geojsonLayer, setGeojsonLayer] = useState<L.GeoJSON | null>(null);
  const [quiz, setQuiz] = useState<{ country: string; choices: string[]; answer: string; done: boolean } | null>(null);
  const [quizScore, setQuizScore] = useState({ correct: 0, total: 0 });
  useEffect(()=>{let active=true;getDB().attempts.toArray().then(rows=>{const attempts=rows.filter(a=>a.source==='atlas');if(active)setQuizScore({total:attempts.length,correct:attempts.filter(a=>a.correct).length})});return()=>{active=false}},[]);
  const { confirm } = useConfirm();

  const { data: maps } = useLiveQuery<AnnotatedMap[]>(() => getDB().maps.toArray());

  useEffect(() => {
    if (selectedMapId === '' && maps.length) setSelectedMapId(maps[0].id);
  }, [maps, selectedMapId]);

  const activeMap = maps.find((m) => m.id === selectedMapId) ?? null;

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;
    const map = L.map(mapRef.current, {
      center: [25, 10],
      zoom: 2,
      minZoom: 1,
      maxZoom: 8,
      worldCopyJump: true,
      attributionControl: true,
      zoomControl: true,
    });
    L.control.scale({ metric: true, imperial: false }).addTo(map);
    mapInstance.current = map;
    markerLayer.current = L.layerGroup().addTo(map);
    measureLayer.current = L.layerGroup().addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      if (measureModeRef.current) {
        const next = [...measurePointsRef.current, event.latlng];
        setMeasurePoints(next);
        const group = measureLayer.current;
        if (!group) return;
        group.clearLayers();
        next.forEach((point, index) => {
          L.circleMarker(point, { radius: 4, color: '#7b6cd0', fillColor: '#7b6cd0', fillOpacity: 1 }).addTo(group);
          if (index > 0) {
            L.polyline([next[index - 1], point], { color: '#7b6cd0', weight: 2, dashArray: '4 4' }).addTo(group);
          }
        });
        if (next.length > 1) {
          let total = 0;
          for (let i = 1; i < next.length; i++) total += next[i - 1].distanceTo(next[i]);
          L.tooltip({ permanent: false })
            .setLatLng(next[next.length - 1])
            .setContent(`${(total / 1000).toFixed(0)} km cumulés`)
            .addTo(group);
        }
      } else {
        setNewMarker((prev) => ({ ...prev, lat: event.latlng.lat.toFixed(4), lng: event.latlng.lng.toFixed(4) }));
      }
    });

    return () => {
      map.remove();
      mapInstance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const measureModeRef = useRef(measureMode);
  const measurePointsRef = useRef(measurePoints);
  useEffect(() => { measureModeRef.current = measureMode; }, [measureMode]);
  useEffect(() => { measurePointsRef.current = measurePoints; }, [measurePoints]);

  /* Fond de carte vectoriel local */
  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    if (geoLayer.current) {
      map.removeLayer(geoLayer.current);
      geoLayer.current = null;
    }
    if (layer === 'vierge') {
      map.getContainer().style.background = 'var(--surface-2)';
      return;
    }
    map.getContainer().style.background = layer === 'relief' ? 'var(--surface-3)' : 'var(--primary-softer)';
    fetch('/geo/world-110m.geojson')
      .then((r) => r.json())
      .then((data: GeoJSON.FeatureCollection) => {
        const geo = L.geoJSON(data, {
          style: (feature) => ({
            color: layer === 'relief' ? '#9aa9bd' : '#a9bfdc',
            weight: 0.7,
            fillColor: layer === 'relief' ? elevationColor(feature?.properties?.name ?? '') : '#eaf1fb',
            fillOpacity: layer === 'relief' ? 0.85 : 0.9,
          }),
          onEachFeature: (feature, created) => {
            const name = feature.properties?.name ?? '';
            created.bindTooltip(name, { sticky: true });
            created.on('click', () => {
              setNewMarker((prev) => ({ ...prev, name: prev.name || name }));
            });
          },
        }).addTo(map);
        geoLayer.current = geo;
      })
      .catch(() => notify('Fond de carte local indisponible', { description: 'Vérifiez que le fichier public/geo/world-110m.geojson est présent.', tone: 'error' }));
  }, [layer]);

  /* Marqueurs de la carte annotée */
  useEffect(() => {
    const group = markerLayer.current;
    if (!group) return;
    group.clearLayers();
    if (!activeMap) return;
    for (const marker of activeMap.markers) {
      const m = L.circleMarker([marker.lat, marker.lng], {
        radius: 6,
        color: '#5b8dd6',
        weight: 2,
        fillColor: '#ffffff',
        fillOpacity: 1,
      })
        .bindPopup(`<strong>${escapeHtml(marker.name)}</strong><br/>${escapeHtml(marker.note ?? '')}`)
        .addTo(group);
      m.on('dblclick', () => {
        void removeMarker(activeMap, marker);
      });
    }
  }, [activeMap]);

  /* Import GeoJSON */
  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    if (geojsonLayer) {
      map.removeLayer(geojsonLayer);
      setGeojsonLayer(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geojsonName]);

  async function removeMarker(mapData: AnnotatedMap, marker: MapMarker) {
    const ok = await confirm({
      title: `Supprimer « ${marker.name} » ?`,
      description: 'Le marqueur sera retiré de cette carte annotée.',
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    await getDB().maps.put({
      ...mapData,
      markers: mapData.markers.filter((m) => m.id !== marker.id),
      updatedAt: Date.now(),
    });
    notify('Marqueur supprimé', { tone: 'success' });
  }

  async function addMarker() {
    if (!activeMap) {
      notify('Aucune carte annotée', { description: 'Créez une carte avant d’ajouter des marqueurs.', tone: 'error' });
      return;
    }
    const lat = Number(newMarker.lat);
    const lng = Number(newMarker.lng);
    if (!newMarker.name.trim() || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      notify('Marqueur incomplet', { description: 'Nom, latitude et longitude sont nécessaires (cliquez sur la carte pour remplir les coordonnées).', tone: 'error' });
      return;
    }
    await getDB().maps.put({
      ...activeMap,
      markers: [
        ...activeMap.markers,
        { id: uid('mk'), name: newMarker.name.trim(), lat, lng, note: newMarker.note.trim(), kind: 'personnel' },
      ],
      updatedAt: Date.now(),
    });
    setNewMarker({ name: '', note: '', lat: '', lng: '' });
    notify('Marqueur ajouté', { tone: 'success' });
  }

  async function createMap() {
    const newMap: AnnotatedMap = {
      id: uid('map'),
      name: `Carte annotée ${maps.length + 1}`,
      description: 'Carte personnelle — marqueurs ajoutés localement.',
      markers: [],
      baseLayer: 'vectoriel',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await getDB().maps.put(newMap);
    setSelectedMapId(newMap.id);
    notify('Carte créée', { tone: 'success' });
  }

  async function importGeojson(file: File) {
    try {
      const text = await file.text();
      const data = JSON.parse(text) as GeoJSON.GeoJsonObject;
      if (!data || typeof data !== 'object' || !('type' in data)) throw new Error('Structure GeoJSON invalide.');
      const map = mapInstance.current;
      if (!map) return;
      const geo = L.geoJSON(data, {
        style: { color: '#c98a1f', weight: 1.5, fillColor: '#c98a1f', fillOpacity: 0.15 },
        onEachFeature: (feature, created) => {
          const label = feature.properties?.name ?? feature.properties?.NAME ?? 'élément';
          created.bindTooltip(String(label));
        },
      }).addTo(map);
      try {
        map.fitBounds(geo.getBounds(), { padding: [20, 20] });
      } catch {
        /* géométrie ponctuelle */
      }
      setGeojsonLayer(geo);
      setGeojsonName(file.name);
      notify('GeoJSON importé', { description: `${file.name} ajouté en surcouche.`, tone: 'success' });
    } catch (err) {
      notify('Import impossible', { description: (err as Error).message, tone: 'error' });
    }
  }

  const totalDistance = useMemo(() => {
    let total = 0;
    for (let i = 1; i < measurePoints.length; i++) total += measurePoints[i - 1].distanceTo(measurePoints[i]);
    return total;
  }, [measurePoints]);

  function startQuiz() {
    const item = CAPITAL_QUIZ[Math.floor(Math.random() * CAPITAL_QUIZ.length)];
    const others = CAPITAL_QUIZ.filter((c) => c.capital !== item.capital)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((c) => c.capital);
    setQuiz({
      country: item.country,
      choices: [item.capital, ...others].sort(() => Math.random() - 0.5),
      answer: item.capital,
      done: false,
    });
  }

  return (
    <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
      <Card padding="md">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <Select value={layer} onChange={(e) => setLayer(e.target.value as Layer)} className="w-auto" aria-label="Fond de carte">
            <option value="vectoriel">Fond vectoriel</option>
            <option value="relief">Relief (estompé)</option>
            <option value="vierge">Carte muette</option>
          </Select>
          <Button size="sm" variant={measureMode ? 'primary' : 'outline'} icon={<Ruler size={13} />} onClick={() => { setMeasureMode((v) => !v); setMeasurePoints([]); measureLayer.current?.clearLayers(); }}>
            {measureMode ? 'Mesure active' : 'Mesurer'}
          </Button>
          {totalDistance > 0 && <Badge tone="violet">{(totalDistance / 1000).toFixed(0)} km</Badge>}
          <Button size="sm" variant="outline" icon={<Upload size={13} />} onClick={() => document.getElementById('geojson-input')?.click()}>GeoJSON</Button>
          <input id="geojson-input" type="file" accept=".geojson,.json,application/geo+json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importGeojson(f); e.target.value = ''; }} />
          {geojsonName && (
            <Badge tone="warn">
              {geojsonName}
              <button onClick={() => setGeojsonName(null)} aria-label="Retirer la surcouche"><X size={9} /></button>
            </Badge>
          )}
          <Button size="sm" variant="ghost" icon={<Locate size={13} />} onClick={() => mapInstance.current?.setView([25, 10], 2)} className="ml-auto">Recentrer</Button>
        </div>
        <div ref={mapRef} className="h-[440px] w-full overflow-hidden rounded-[11px] border border-line" />
        <p className="mt-1.5 text-[10.5px] leading-relaxed text-ink-3">
          Fond de carte : contours Natural Earth 1:110m (domaine public), fichier local <code>public/geo/world-110m.geojson</code>.
          Aucune tuile distante n’est chargée : l’atlas fonctionne hors ligne. Le rendu « relief » est une stylisation
          indicative, pas un modèle d’élévation réel.
        </p>
      </Card>

      <div className="space-y-3">
        <Card padding="md">
          <SectionHeader
            title="Cartes annotées"
            description={`${activeMap?.markers.length ?? 0} marqueur(s).`}
            icon={<MapPin size={15} />}
            action={<Button size="sm" variant="ghost" icon={<Plus size={13} />} onClick={createMap}>Nouvelle</Button>}
          />
          <Select value={selectedMapId} onChange={(e) => setSelectedMapId(e.target.value)} aria-label="Choisir une carte">
            {maps.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            {!maps.length && <option value="">Aucune carte</option>}
          </Select>
          {activeMap && (
            <>
              <div className="mt-2 space-y-1">
                {activeMap.markers.map((marker) => (
                  <div key={marker.id} className="flex items-center gap-2 rounded-lg border border-line px-2 py-1 text-[11.5px]">
                    <span className="min-w-0 flex-1 truncate">{marker.name}</span>
                    <span className="shrink-0 tabular-nums text-ink-3">{marker.lat.toFixed(1)} ; {marker.lng.toFixed(1)}</span>
                    <button onClick={() => removeMarker(activeMap, marker)} className="text-ink-3 hover:text-danger" aria-label="Supprimer le marqueur">
                      <Trash2 size={11} />
                    </button>
                  </div>
                ))}
                {!activeMap.markers.length && <EmptyState title="Carte vide" description="Cliquez sur la carte pour préremplir les coordonnées d’un nouveau marqueur." />}
              </div>
              <div className="mt-2 space-y-1.5">
                <Field label="Nom du marqueur"><Input value={newMarker.name} onChange={(e) => setNewMarker({ ...newMarker, name: e.target.value })} placeholder="Ex. Verdun" /></Field>
                <Field label="Note"><Input value={newMarker.note} onChange={(e) => setNewMarker({ ...newMarker, note: e.target.value })} placeholder="Bataille de 1916" /></Field>
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Latitude"><Input value={newMarker.lat} onChange={(e) => setNewMarker({ ...newMarker, lat: e.target.value })} placeholder="49.16" /></Field>
                  <Field label="Longitude"><Input value={newMarker.lng} onChange={(e) => setNewMarker({ ...newMarker, lng: e.target.value })} placeholder="5.38" /></Field>
                </div>
                <Button size="sm" variant="primary" icon={<Plus size={13} />} onClick={addMarker}>Ajouter le marqueur</Button>
              </div>
            </>
          )}
        </Card>

        <Card padding="md">
          <SectionHeader title="Quiz de localisation" description="Capitales — données factuelles stables." />
          {quiz ? (
            <div>
              <p className="text-[13px]">Capitale de <strong>{quiz.country}</strong> ?</p>
              <div className="mt-1.5 grid gap-1">
                {quiz.choices.map((choice) => (
                  <button
                    key={choice}
                    disabled={quiz.done}
                    onClick={() => {
                      setQuiz({ ...quiz, done: true });
                      void recordAttempt({exercise:{id:'atlas-capital:'+quiz.country,conceptId:'atlas-capitales',subjectId:'hg',chapterId:'atlas-geo',title:'Capitale de '+quiz.country,prompt:'Quelle est la capitale de '+quiz.country+' ?',answer:quiz.answer,solution:['La capitale est '+quiz.answer+'.'],difficulty:1},given:choice,source:'atlas',durationMs:0});
                      setQuizScore((s) => ({ correct: s.correct + (choice === quiz.answer ? 1 : 0), total: s.total + 1 }));
                    }}
                    className={`rounded-[9px] border px-2.5 py-1.5 text-left text-[12.5px] ${quiz.done ? (choice === quiz.answer ? 'border-ok bg-ok-soft' : 'border-line opacity-70') : 'border-line hover:bg-surface-2'}`}
                  >
                    {choice}
                  </button>
                ))}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <Button size="sm" variant="outline" onClick={startQuiz}>Question suivante</Button>
                <span className="text-[11px] text-ink-3">{quizScore.correct}/{quizScore.total}</span>
              </div>
            </div>
          ) : (
            <Button size="sm" variant="primary" onClick={startQuiz}>Commencer le quiz</Button>
          )}
        </Card>
      </div>
    </div>
  );
}

function elevationColor(name: string): string {
  // Stylisation déterministe par pays : aucune donnée d'élévation réelle revendiquée.
  const palette = ['#dfe8d6', '#e6ead1', '#e9e3d0', '#dfe6ea', '#e4e0ea'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) % 997;
  return palette[hash % palette.length];
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}
