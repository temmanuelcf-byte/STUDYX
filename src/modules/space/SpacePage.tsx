import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { PageHeader } from '../../arena/shared/components/ui';
import { WebGLStage } from '../exploration-shared/WebGLStage';
import { AU_KM, bodies, dateOfDay, JPL_SOURCE, MAX_DAYS, RADIUS_SOURCE, SUN_SOURCE, orbitalPoint, type Scale } from './orbits';
import '../exploration-shared/exploration.css';

const SolarScene = lazy(() => import('./SolarScene'));

const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' });

export default function SpacePage() {
  const [params, setParams] = useSearchParams();
  const body = bodies.find(item => item.id === params.get('objet')) ?? bodies[3];
  const [day, setDay] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(30);
  const [scale, setScale] = useState<Scale>('learning');
  const [orbits, setOrbits] = useState(true);
  const [angle, setAngle] = useState(0);

  useEffect(() => {
    if (!playing || scale === 'sizes') return;
    const interval = window.setInterval(() => {
      if (!document.hidden) setDay(value => Math.min(MAX_DAYS, value + speed / 12));
    }, 1000 / 12);
    return () => clearInterval(interval);
  }, [playing, scale, speed]);

  const selectedOrbit = body.orbit;
  const distance = selectedOrbit ? Math.hypot(...orbitalPoint(selectedOrbit, day)) : null;
  const select = (id: string) => setParams({ objet: id }, { replace: true });
  const scene = { days: day, scale, orbits, select, selected: body.id, angle };
  const alternative = <div className="sx-explore-fallback">
    <h2>Positions calculées</h2>
    <p>Les distances au Soleil restent disponibles ci-dessous.</p>
    <ul>{bodies.filter(item => item.orbit).map(item =>
      <li key={item.id}><button className="btn btn-soft" type="button" onClick={() => select(item.id)}>{item.name}</button>
        {' '}{number.format(Math.hypot(...orbitalPoint(item.orbit!, day)))} UA</li>)}</ul>
  </div>;

  return <>
    <PageHeader title="STUDYX Space" description="Explore le Soleil et les huit planètes. Avance dans le temps pour observer leurs orbites."
      actions={<Link className="btn btn-soft" to="/atlas-monde?tab=terre">STUDYX Atlas</Link>} />
    <div className="sx-explore-layout">
      <WebGLStage label="Scène du système solaire" fallback={alternative}>
        <Suspense fallback={<p className="sx-explore-fallback" role="status">Chargement de la scène…</p>}>
          <SolarScene {...scene} />
        </Suspense>
      </WebGLStage>
      <aside className="sx-explore-info" aria-label="Données et réglages du système solaire">
        <label htmlFor="space-body">Objet céleste</label>
        <select id="space-body" value={body.id} onChange={event => select(event.target.value)}>
          {bodies.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <h2>{body.name}</h2>
        <dl><div><dt>Rayon moyen</dt><dd>{number.format(body.radiusKm)} km</dd></div>
          {selectedOrbit && distance !== null && <>
            <div><dt>Demi-grand axe (J2000)</dt><dd>{number.format(selectedOrbit.epoch[0])} UA</dd></div>
            <div><dt>Excentricité (J2000)</dt><dd>{selectedOrbit.epoch[1].toLocaleString('fr-FR', { maximumFractionDigits: 4 })}</dd></div>
            <div><dt>Distance au Soleil</dt><dd>{number.format(distance)} UA</dd></div>
          </>}
        </dl>
        <label htmlFor="space-scale">Échelle</label>
        <select id="space-scale" value={scale} onChange={event => setScale(event.target.value as Scale)}>
          <option value="learning">Vue pédagogique</option><option value="linear">Échelle linéaire en UA</option><option value="sizes">Comparer les tailles</option>
        </select>
        <p>{scale === 'learning' ? 'Distances comprimées et planètes agrandies.' :
          scale === 'linear' ? 'Distances et rayons sur la même échelle. Les planètes peuvent être invisibles à ce zoom.' :
            'Rayons proportionnels. Les espacements servent à la comparaison.'}</p>
        <label><input type="checkbox" checked={orbits} disabled={scale === 'sizes'} onChange={event => setOrbits(event.target.checked)} /> Trajectoires de référence à J2000</label>
        <div className="sx-explore-row" aria-label="Orientation de la caméra">
          <button type="button" className="btn btn-soft" onClick={() => setAngle(value => value - Math.PI / 12)}>Tourner à gauche</button>
          <button type="button" className="btn btn-soft" onClick={() => setAngle(value => value + Math.PI / 12)}>Tourner à droite</button>
        </div>
        <p>1 UA = {number.format(AU_KM)} km. Positions approximatives JPL. Pour la Terre, le modèle suit le barycentre Terre–Lune.</p>
        <p className="sx-explore-row"><a href={JPL_SOURCE}>Orbites JPL</a><a href={body.id === 'sun' ? SUN_SOURCE : RADIUS_SOURCE}>{body.id === 'sun' ? 'Rayon nominal UAI' : 'Rayons JPL'}</a></p>
      </aside>
      <section className="sx-explore-timeline" aria-label="Chronologie orbitale">
        <div className="sx-explore-row">
          <button className="btn btn-primary" type="button" disabled={scale === 'sizes'} onClick={() => {
            if (day >= MAX_DAYS) setDay(0);
            setPlaying(value => !value || day >= MAX_DAYS);
          }}>{playing && day < MAX_DAYS ? <><Pause size={16}/>Pause</> : <><Play size={16}/>Démarrer</>}</button>
          <button className="btn btn-soft" type="button" onClick={() => { setDay(0); setPlaying(false); }}><RotateCcw size={16}/>J2000</button>
          <label htmlFor="space-speed">Vitesse</label>
          <select id="space-speed" value={speed} onChange={event => setSpeed(Number(event.target.value))}>
            <option value="1">1 jour/s</option><option value="30">30 jours/s</option><option value="365">365 jours/s</option>
          </select>
          <output>{date.format(dateOfDay(day))}</output>
        </div>
        <label htmlFor="space-date">Date de simulation (2000–2049)</label>
        <input id="space-date" type="range" min="0" max={MAX_DAYS} value={Math.floor(day)} onChange={event => { setPlaying(false); setDay(Number(event.target.value)); }} />
      </section>
    </div>
  </>;
}
