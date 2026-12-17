export type OrbitValues = readonly [a: number, e: number, inclination: number, meanLongitude: number, perihelion: number, node: number];
export type Orbit = { epoch: OrbitValues; rates: OrbitValues };
export type Body = { id: string; name: string; radiusKm: number; color: string; orbit?: Orbit };

export const JPL_SOURCE = 'https://ssd.jpl.nasa.gov/planets/approx_pos.html';
export const RADIUS_SOURCE = 'https://ssd.jpl.nasa.gov/planets/phys_par.html';
export const SUN_SOURCE = 'https://arxiv.org/abs/1510.07674';
export const AU_KM = 149597870.7;
export const MAX_DAYS = 18262;
export const bodies: readonly Body[] = [
  { id: 'sun', name: 'Soleil', radiusKm: 695700, color: '#ffc279' },
  { id: 'mercury', name: 'Mercure', radiusKm: 2439.4, color: '#aaa6a9', orbit: {
    epoch: [.38709927,.20563593,7.00497902,252.25032350,77.45779628,48.33076593], rates: [.00000037,.00001906,-.00594749,149472.67411175,.16047689,-.12534081] } },
  { id: 'venus', name: 'Vénus', radiusKm: 6051.8, color: '#dfb581', orbit: {
    epoch: [.72333566,.00677672,3.39467605,181.97909950,131.60246718,76.67984255], rates: [.00000390,-.00004107,-.00078890,58517.81538729,.00268329,-.27769418] } },
  { id: 'earth', name: 'Terre', radiusKm: 6371.0084, color: '#59a9e4', orbit: {
    epoch: [1.00000261,.01671123,-.00001531,100.46457166,102.93768193,0], rates: [.00000562,-.00004392,-.01294668,35999.37244981,.32327364,0] } },
  { id: 'mars', name: 'Mars', radiusKm: 3389.5, color: '#d7856f', orbit: {
    epoch: [1.52371034,.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891], rates: [.00001847,.00007882,-.00813131,19140.30268499,.44441088,-.29257343] } },
  { id: 'jupiter', name: 'Jupiter', radiusKm: 69911, color: '#cfaa8f', orbit: {
    epoch: [5.20288700,.04838624,1.30439695,34.39644051,14.72847983,100.47390909], rates: [-.00011607,-.00013253,-.00183714,3034.74612775,.21252668,.20469106] } },
  { id: 'saturn', name: 'Saturne', radiusKm: 58232, color: '#dfcda0', orbit: {
    epoch: [9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448], rates: [-.00125060,-.00050991,.00193609,1222.49362201,-.41897216,-.28867794] } },
  { id: 'uranus', name: 'Uranus', radiusKm: 25362, color: '#93cfdb', orbit: {
    epoch: [19.18916464,.04725744,.77263783,313.23810451,170.95427630,74.01692503], rates: [-.00196176,-.00004397,-.00242939,428.48202785,.40805281,.04240589] } },
  { id: 'neptune', name: 'Neptune', radiusKm: 24622, color: '#7295f2', orbit: {
    epoch: [30.06992276,.00859048,1.77004347,-55.12002969,44.96476227,131.78422574], rates: [.00026291,.00005105,.00035372,218.45945325,-.32241464,-.00508664] } },
];

const rad = Math.PI / 180;
export type Point3 = [number, number, number];

export function solveKepler(mean: number, eccentricity: number): number {
  let anomaly = mean;
  for (let i = 0; i < 10; i++) {
    anomaly -= (anomaly - eccentricity * Math.sin(anomaly) - mean) / (1 - eccentricity * Math.cos(anomaly));
  }
  return anomaly;
}

export function orbitalPoint(orbit: Orbit, days: number, phase?: number): Point3 {
  const values = orbit.epoch.map((v, i) => v + orbit.rates[i] * days / 36525);
  const [a, e, inc, longitude, perihelion, node] = values;
  const w = (perihelion - node) * rad;
  const n = node * rad;
  const i = inc * rad;
  const mean = (((longitude - perihelion + 180) % 360 + 360) % 360 - 180) * rad;
  const anomaly = phase ?? solveKepler(mean, e);
  const x = a * (Math.cos(anomaly) - e);
  const y = a * Math.sqrt(1 - e * e) * Math.sin(anomaly);
  const u = x * Math.cos(w) - y * Math.sin(w);
  const v = x * Math.sin(w) + y * Math.cos(w);
  return [u * Math.cos(n) - v * Math.cos(i) * Math.sin(n), v * Math.sin(i), -(u * Math.sin(n) + v * Math.cos(i) * Math.cos(n))];
}

export type Scale = 'learning' | 'linear' | 'sizes';

export function visualPoint(point: Point3, scale: Scale): Point3 {
  if (scale === 'linear') return point;
  const radius = Math.hypot(...point);
  if (!radius) return point;
  const factor = 30 * Math.log1p(radius * 1.8) / Math.log1p(30 * 1.8) / radius;
  return [point[0] * factor, point[1] * factor, point[2] * factor];
}

export function bodyPoint(body: Body, days: number, scale: Scale): Point3 {
  if (scale === 'sizes') {
    const index = bodies.indexOf(body);
    return index === 0 ? [-19, 0, 0] : [-5 + (index - 1) * 4.3, 0, 0];
  }
  return body.orbit ? visualPoint(orbitalPoint(body.orbit, days), scale) : [0, 0, 0];
}

export function bodyRadius(body: Body, scale: Scale) {
  if (scale === 'linear') return body.radiusKm / AU_KM;
  if (scale === 'sizes') return body.radiusKm / 90000;
  return body.id === 'sun' ? 1.65 : Math.max(.31, Math.sqrt(body.radiusKm) / 230);
}

export const dateOfDay = (day: number) => new Date(Date.UTC(2000, 0, 1, 12) + day * 86400000);
