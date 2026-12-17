import { geoCentroid, geoContains } from 'd3-geo';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { distanceKm, type GeoCoordinate } from '../../../modules/exploration-shared/coordinates';
import { readLayers, saveLayers } from '../../../modules/exploration-shared/savedLayers';
import { explorationDatasets } from '../../../modules/exploration-shared/datasets';
import { WebGLStage } from '../../../modules/exploration-shared/WebGLStage';
import { orientWorld, type World } from './globeGeometry';
import { globePlaces } from './places';
import '../../../modules/exploration-shared/exploration.css';

const TerraScene = lazy(() => import('./TerraScene'));
type Country = World['features'][number];
type Choice = { point: GeoCoordinate; country?: Country; place?: (typeof globePlaces)[number] };
const [boundaries, imagery] = explorationDatasets;
const paris = { lat: 48.86, lng: 2.35 };
const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
const normal = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('fr').trim();
const text = (country: Country, key: string) => String(country.properties?.[key] ?? '');

export default function TerraPanel() {
  const [world, setWorld] = useState<World | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [camera, setCamera] = useState<GeoCoordinate>(paris);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [distance, setDistance] = useState(3.2);
  const [hour, setHour] = useState(12);
  const [borders, setBorders] = useState(() => readLayers().borders);
  const [grid, setGrid] = useState(() => readLayers().grid);
  const [cities, setCities] = useState(() => readLayers().cities);
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch(boundaries.asset.path, { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('Données indisponibles');
      return response.json();
    }).then((data: World) => { if (!controller.signal.aborted) setWorld(orientWorld(data)); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [retry]);

  const countryAt = (point: GeoCoordinate) => world?.features.find(feature => geoContains(feature, [point.lng, point.lat]));
  function onLocate(point: GeoCoordinate) {
    setChoice({ point, country: countryAt(point) });
  }
  function onCity(name: string) {
    const place = globePlaces.find(item => item.capital === name);
    if (!place) return;
    setChoice({ point: place, country: countryAt(place), place });
    setCamera(place);
    setQuery('');
  }

  const options = useMemo(() => globePlaces.filter(place =>
    normal(`${place.capital} ${place.country}`).includes(normal(query))), [query]);
  const countries = query.trim() ? world?.features.filter(country =>
    normal(text(country, 'name')).includes(normal(query))).slice(0, 7) ?? [] : [];
  function selectCountry(country: Country) {
    const [lng, lat] = geoCentroid(country);
    const point = { lat, lng };
    setChoice({ point, country });
    setCamera(point);
    setQuery('');
  }

  const fallback = <div className="sx-explore-fallback">
    <h2>Vue de remplacement</h2>
    <p>Les repères et leurs coordonnées restent disponibles dans le panneau.</p>
    <p className="sx-explore-row"><Link className="btn btn-soft" to="/atlas-monde?tab=geographie">Ouvrir la carte 2D</Link>
      <Link className="btn btn-soft" to="/atlas-monde?tab=globe">Globe orthographique</Link></p>
  </div>;

  return <section className="sx-explore-layout" aria-label="Atlas terrestre 3D">
    <WebGLStage label="Scène cartographique" fallback={fallback}>
      {world ? <Suspense fallback={<p className="sx-explore-fallback" role="status">Chargement de la 3D…</p>}>
        <TerraScene world={world} camera={camera} distance={distance} selected={choice?.point ?? null}
          borders={borders} grid={grid} cities={cities} hour={hour} onLocate={onLocate} onCity={onCity} fallback={fallback} />
      </Suspense> : <div className="sx-explore-fallback" role="status">{failed
        ? <>Frontières indisponibles. <button className="btn btn-soft" type="button" onClick={() => { setFailed(false); setRetry(value => value + 1); }}>Réessayer</button></>
        : 'Chargement des frontières…'}</div>}
    </WebGLStage>
    <aside className="sx-explore-info" aria-label="Informations et couches du globe">
      <label htmlFor="terra-search">Rechercher un pays, une capitale ou un repère</label>
      <input id="terra-search" type="search" value={query} onChange={event => setQuery(event.target.value)} />
      {query.trim() && (options.length || countries.length ? <ul>
        {options.map(place => <li key={place.capital}><button className="btn btn-soft" type="button" onClick={() => onCity(place.capital)}>{place.capital} · {place.country}</button></li>)}
        {countries.map(country => <li key={text(country, 'name')}><button className="btn btn-soft" type="button" onClick={() => selectCountry(country)}>{text(country, 'name')} · territoire</button></li>)}
      </ul> : <p role="status">Aucun lieu trouvé.</p>)}
      <label htmlFor="terra-place">Choisir un repère</label>
      <select id="terra-place" value={choice?.place?.capital ?? ''} onChange={event => onCity(event.target.value)}>
        <option value="" disabled>Capitale ou ville</option>
        {globePlaces.map(place => <option key={place.capital}>{place.capital}</option>)}
      </select>
      <div aria-live="polite">
        {!choice ? <p>Touche un territoire sur le globe ou choisis un repère pour afficher sa fiche.</p> : <>
          <h2>{choice.place?.capital ?? (choice.country ? text(choice.country, 'name') : 'Point sélectionné')}</h2>
          <dl>
            {choice.place && <div><dt>Territoire</dt><dd>{choice.place.country}</dd></div>}
            {choice.country && <>
              <div><dt>Nom sur la carte</dt><dd>{text(choice.country, 'name')}</dd></div>
              <div><dt>Code du jeu de données</dt><dd>{text(choice.country, 'iso')}</dd></div>
              <div><dt>Continent</dt><dd>{text(choice.country, 'continent')}</dd></div>
            </>}
            <div><dt>Latitude</dt><dd>{number.format(choice.point.lat)}°</dd></div>
            <div><dt>Longitude</dt><dd>{number.format(choice.point.lng)}°</dd></div>
            <div><dt>Distance à Paris</dt><dd>{number.format(distanceKm(paris, choice.point))} km</dd></div>
          </dl>
        </>}
      </div>
      <fieldset><legend>Couches superposables</legend>
        <div className="sx-explore-row">
          <label><input type="checkbox" checked={borders} onChange={event => setBorders(event.target.checked)} /> Frontières</label>
          <label><input type="checkbox" checked={grid} onChange={event => setGrid(event.target.checked)} /> Grille</label>
          <label><input type="checkbox" checked={cities} onChange={event => setCities(event.target.checked)} /> Repères</label>
        </div>
        <button className="btn btn-soft" type="button" onClick={() => {
          void saveLayers({ borders, grid, cities }).then(ok => setNotice(ok ? 'Couches enregistrées.' : 'Enregistrement indisponible.'));
        }}>Enregistrer les couches</button>
        {notice && <p role="status">{notice}</p>}
      </fieldset>
      <div className="sx-explore-row">
        <button type="button" className="btn btn-soft" onClick={() => setCamera(point => ({ ...point, lng: point.lng - 25 }))}>Ouest</button>
        <button type="button" className="btn btn-soft" onClick={() => setCamera(point => ({ ...point, lng: point.lng + 25 }))}>Est</button>
        <Link className="btn btn-soft" to="/atlas-monde?tab=geographie">Carte 2D</Link>
      </div>
      <label htmlFor="terra-zoom">Distance de la caméra</label>
      <input id="terra-zoom" type="range" min="1.25" max="6" step=".05" value={distance} onChange={event => setDistance(Number(event.target.value))} />
      <label htmlFor="terra-hour">Éclairage à l’équinoxe · {hour} h UTC</label>
      <input id="terra-hour" type="range" min="0" max="23" value={hour} onChange={event => setHour(Number(event.target.value))} />
      <p>Frontières généralisées <a href={boundaries.source}>Natural Earth 1:110 M</a>. Image <a href={imagery.source}>Blue Marble, NASA Earth Observatory</a>.</p>
    </aside>
  </section>;
}
