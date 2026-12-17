import { geoGraticule10, geoPath } from 'd3-geo';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, LocateFixed, MapPin, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { globeChallenges, globePlaces, type GlobePlace } from './places';
import { globeRadius, globeSize, globeView, homeView, orientWorld, projectionFor, sideOfEquator, visibleOnGlobe, type View, type World } from './globeGeometry';
import './globe.css';

const grid = geoGraticule10();
const equator = { type: 'LineString' as const, coordinates: Array.from({ length: 181 }, (_, i) => [i * 2 - 180, 0]) };
const format = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const coordinate = (n: number, positive: string, negative: string) => `${format.format(Math.abs(n))}° ${n < 0 ? negative : positive}`;
const findPlace = (name: string) => globePlaces.find(place => place.capital === name);
const directions = [
  { label: 'Tourner vers l’ouest', icon: ArrowLeft, lat: 0, lng: -15 },
  { label: 'Tourner vers l’est', icon: ArrowRight, lat: 0, lng: 15 },
  { label: 'Tourner vers le nord', icon: ArrowUp, lat: 15, lng: 0 },
  { label: 'Tourner vers le sud', icon: ArrowDown, lat: -15, lng: 0 },
];

export default function GlobePanel() {
  const [view, setView] = useState<View>(homeView);
  const [zoom, setZoom] = useState(1);
  const [gridVisible, setGridVisible] = useState(true);
  const [place, setPlace] = useState<GlobePlace>(globePlaces[0]);
  const [world, setWorld] = useState<World | null>(null);
  const [mapError, setMapError] = useState(false);
  const [loadKey, reload] = useState(0);
  const [round, setRound] = useState<number | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; view: View } | null>(null);
  const projection = useMemo(() => projectionFor(view, zoom), [view, zoom]);
  const challenge = round === null ? undefined : globeChallenges[round];
  const target = challenge ? findPlace(challenge[0]) : undefined;
  const completed = round === globeChallenges.length;

  useEffect(() => {
    const controller = new AbortController();
    fetch('/geo/world-110m.geojson', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Fond indisponible');
        return response.json();
      })
      .then((data: World) => { if (!controller.signal.aborted) setWorld(orientWorld(data)); })
      .catch(() => { if (!controller.signal.aborted) setMapError(true); });
    return () => controller.abort();
  }, [loadKey]);

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    const frame = requestAnimationFrame(() => {
      const px = context.canvas.width / globeSize;
      context.setTransform(px, 0, 0, px, 0, 0);
      context.clearRect(0, 0, globeSize, globeSize);
      const path = geoPath(projection, context);
      const center = globeSize / 2;
      const radius = globeRadius * zoom;
      const ocean = context.createRadialGradient(center - radius * .25, center - radius * .3, 0, center, center, radius);
      ocean.addColorStop(0, '#28466b');
      ocean.addColorStop(1, '#101e3b');
      context.beginPath();
      path({ type: 'Sphere' });
      context.fillStyle = ocean;
      context.fill();
      context.strokeStyle = '#7f99c2';
      context.lineWidth = 1;
      context.stroke();
      if (world) {
        context.beginPath();
        path(world);
        context.fillStyle = '#788d82';
        context.fill();
        context.strokeStyle = '#394e55';
        context.lineWidth = .55;
        context.stroke();
      }
      if (gridVisible) {
        context.beginPath();
        path(grid);
        context.strokeStyle = '#cfdef74a';
        context.lineWidth = .55;
        context.stroke();
        context.beginPath();
        path(equator);
        context.strokeStyle = '#a1d1e6b5';
        context.lineWidth = 1;
        context.stroke();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [projection, world, gridVisible, zoom]);

  function rotate(lat: number, lng: number) {
    setView(current => globeView(current.lat + lat, current.lng + lng));
  }

  function focusPlace(next: GlobePlace) {
    setPlace(next);
    setView(globeView(next.lat, next.lng));
  }

  function goToRound(index: number) {
    setRound(index);
    setChoice(null);
    const next = findPlace(globeChallenges[index]?.[0]);
    if (next) setView(globeView(next.lat, next.lng));
    setZoom(1);
  }

  function startQuiz() {
    setScore(0);
    goToRound(0);
  }

  function exitQuiz() {
    setRound(null);
    setChoice(null);
    focusPlace(place);
  }

  function pickAnswer(answer: string) {
    if (choice || !target) return;
    setChoice(answer);
    if (answer === target.capital) setScore(value => value + 1);
  }

  const markers = target ? [target] : round === null ? globePlaces : [];
  const selectedPoint = target ?? place;

  return <section className="atlas-globe" aria-label="Globe interactif">
    <div className="atlas-globe__stage">
      <div className="atlas-globe__board" tabIndex={0} role="group" aria-label="Globe terrestre"
        aria-describedby="atlas-globe-help"
        onKeyDown={event => {
          if (event.target !== event.currentTarget) return;
          const direction = { ArrowLeft: directions[0], ArrowRight: directions[1], ArrowUp: directions[2], ArrowDown: directions[3] }[event.key];
          if (!direction) return;
          event.preventDefault();
          rotate(direction.lat, direction.lng);
        }}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest('button')) return;
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, view };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const start = drag.current;
          if (!start || start.id !== event.pointerId) return;
          const step = 150 / Math.max(1, event.currentTarget.clientWidth * zoom);
          setView(globeView(start.view.lat + (event.clientY - start.y) * step, start.view.lng - (event.clientX - start.x) * step));
        }}
        onLostPointerCapture={() => { drag.current = null; }}>
        <canvas aria-hidden="true" ref={canvas} width={960} height={960} />
        {markers.filter(point => visibleOnGlobe(view, point)).map(point => {
          const [x, y] = projection([point.lng, point.lat])!;
          if (x < 14 || x > globeSize - 14 || y < 14 || y > globeSize - 14) return null;
          const active = point.capital === selectedPoint.capital;
          const position = { left: `${x / globeSize * 100}%`, top: `${y / globeSize * 100}%` };
          return target
            ? <span key={point.capital} className="atlas-globe__pin" data-active="true" style={position} aria-hidden="true" />
            : <button key={point.capital} type="button" className="atlas-globe__pin" style={position} data-active={active}
                aria-label={point.capital} onClick={() => focusPlace(point)} title={point.capital} />;
        })}
      </div>
      {!world && <p className="atlas-globe__notice" role="status">{mapError
        ? <>Fond de carte indisponible. <button type="button" onClick={() => { setMapError(false); reload(key => key + 1); }}>Réessayer</button></>
        : 'Chargement des contours…'}</p>}
      <p className="atlas-globe__help" id="atlas-globe-help">Glisse le globe pour tourner, ou utilise les flèches du clavier.</p>
    </div>

    <div className="atlas-globe__panel">
      <div className="atlas-globe__section">
        {round === null ? <>
          <h2>Explorer la Terre</h2>
          <label htmlFor="atlas-globe-place">Aller à un lieu</label>
          <select id="atlas-globe-place" value={place.capital} onChange={event => {
            const next = findPlace(event.target.value);
            if (next) focusPlace(next);
          }}>
            {globePlaces.map(item => <option key={item.capital}>{item.capital}</option>)}
          </select>
          <div className="atlas-globe__place" aria-live="polite">
            <MapPin size={18} aria-hidden="true" />
            <div><h3>{place.capital}</h3><p>{place.country}</p>
              <p>{coordinate(place.lat, 'N', 'S')} · {coordinate(place.lng, 'E', 'O')}</p>
              <p>{sideOfEquator(place.lat)}</p>
            </div>
          </div>
          <button type="button" className="atlas-globe__action" onClick={startQuiz}>Défi des repères</button>
        </> : <>
          <h2>Défi des repères</h2>
          {completed ? <>
            <p role="status"><strong>{score} sur {globeChallenges.length}</strong> repères retrouvés.</p>
            <button type="button" className="atlas-globe__action" onClick={startQuiz}>Rejouer</button>
          </> : challenge && target && <>
            <p>Question {round + 1} sur {globeChallenges.length}. Quelle ville correspond au repère cyan ?</p>
            <p className="atlas-globe__coordinates">Repère {coordinate(target.lat, "N", "S")} · {coordinate(target.lng, "E", "O")}</p>
            <div className="atlas-globe__options">
              {[...challenge].sort((a, b) => a.localeCompare(b, 'fr')).map(answer => (
                <button key={answer} type="button" disabled={choice !== null} onClick={() => pickAnswer(answer)}>{answer}</button>
              ))}
            </div>
            {choice && <>
              <p role="status">{choice === target.capital ? 'Bonne réponse.' : 'Le repère indique'} <strong>{target.capital}</strong> · {target.country}.</p>
              <button type="button" className="atlas-globe__action" onClick={() => goToRound(round + 1)}>
                {round + 1 === globeChallenges.length ? 'Voir le résultat' : 'Question suivante'}
              </button>
            </>}
          </>}
          <button type="button" onClick={exitQuiz}>Revenir à l’exploration</button>
        </>}
      </div>

      <div className="atlas-globe__section">
        <h3>Orientation et zoom</h3>
        <div className="atlas-globe__controls">
          {directions.map(({ label, icon: Icon, lat, lng }) => <button key={label} type="button" aria-label={label} title={label} onClick={() => rotate(lat, lng)}><Icon size={18} aria-hidden="true" /></button>)}
          <button type="button" aria-label="Centrer le repère" title="Centrer le repère"
            onClick={() => setView(globeView(selectedPoint.lat, selectedPoint.lng))}><LocateFixed size={18} aria-hidden="true" /></button>
          <button type="button" aria-label="Réinitialiser la vue" title="Réinitialiser la vue"
            onClick={() => { setView(target ? globeView(target.lat, target.lng) : homeView); setZoom(1); }}>
            <RotateCcw size={18} aria-hidden="true" />
          </button>
        </div>
        <label htmlFor="atlas-globe-zoom">Zoom</label>
        <input id="atlas-globe-zoom" type="range" min="0.85" max="1.65" step="0.05" value={zoom}
          onChange={event => setZoom(Number(event.target.value))} />
        <label><input type="checkbox" checked={gridVisible} onChange={event => setGridVisible(event.target.checked)} /> Parallèles et méridiens</label>
      </div>
      <p className="atlas-globe__credit">Contours simplifiés · Natural Earth 1:110 M</p>
    </div>
  </section>;
}
