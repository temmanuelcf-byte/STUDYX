import { auMetres } from './units';

export type ScaleObject = {
  id: string;
  name: string;
  metres: number;
  metric: string;
  source: string;
  lesson: string;
  route?: string;
};

const nasa = 'https://ssd.jpl.nasa.gov/planets/phys_par.html';
const openstax = 'https://openstax.org/details/books/biology-2e';
export const scaleObjects: readonly ScaleObject[] = [
  {id:'proton',name:'Proton',metres:8.4e-16,metric:'Rayon de charge approximatif',source:'https://physics.nist.gov/cgi-bin/cuu/Value?rp',lesson:'pc-04',route:'/infinity/quantum'},
  {id:'atom',name:'Atome d’hydrogène',metres:5.292e-11,metric:'Rayon de Bohr, échelle caractéristique',source:'https://physics.nist.gov/cgi-bin/cuu/Value?bohrrada0',lesson:'pc-04',route:'/infinity/quantum'},
  {id:'cell',name:'Cellule animale',metres:2e-5,metric:'Exemple pédagogique de diamètre ; les cellules varient en taille',source:openstax,lesson:'svt-04',route:'/infinity/genesis'},
  {id:'person',name:'Personne adulte',metres:1.7,metric:'Exemple de taille, choisi comme repère',source:'https://ourworldindata.org/human-height',lesson:'math-04',route:'/infinity/anatomy'},
  {id:'earth',name:'Terre',metres:1.27420168e7,metric:'Diamètre moyen, deux fois le rayon moyen JPL',source:nasa,lesson:'snt-04',route:'/atlas-monde?tab=terre'},
  {id:'sun',name:'Soleil',metres:1.3914e9,metric:'Diamètre nominal, deux fois le rayon nominal UAI',source:'https://arxiv.org/abs/1510.07674',lesson:'pc-09',route:'/space?objet=sun'},
  {id:'au',name:'Unité astronomique',metres:auMetres,metric:'Longueur définie exactement par l’UAI',source:'https://ssd.jpl.nasa.gov/astro_par.html',lesson:'pc-09',route:'/space'},
  {id:'galaxy',name:'Voie lactée',metres:9.46e20,metric:'Diamètre approximatif du disque stellaire, environ 100 000 années-lumière',source:'https://imagine.gsfc.nasa.gov/features/cosmic/milkyway_info.html',lesson:'math-04',route:'/space'},
];

export const scaleBounds = {min:-18,max:27} as const;
export function closestScale(exponent: number) {
  return scaleObjects.reduce((best, object) => Math.abs(Math.log10(object.metres) - exponent) < Math.abs(Math.log10(best.metres) - exponent) ? object : best);
}

export function sphereRatio(first: number, second: number): number {
  if (![first, second].every(value => Number.isFinite(value) && value > 0)) throw new Error('Choisis deux longueurs strictement positives.');
  return first / second;
}

export type Point3 = readonly [number, number, number];
export function triangle(a: Point3, b: Point3, c: Point3) {
  const u = b.map((coordinate, i) => coordinate - a[i]);
  const v = c.map((coordinate, i) => coordinate - a[i]);
  return {
    area: Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2,
    sides: [Math.hypot(...u), Math.hypot(...v), Math.hypot(...b.map((coordinate, i) => coordinate - c[i]))],
  };
}

export interface Experiment<State> {
  unit: string;
  evaluate(seconds: number): State;
}
export function measures<State extends object>(experiment: Experiment<State>, duration: number, step: number) {
  if (!Number.isFinite(duration) || !Number.isFinite(step) || duration < 0 || step <= 0 || duration / step > 10000) throw new Error('Intervalle de mesure invalide.');
  return Array.from({length:Math.floor(duration / step) + 1}, (_, index) => {
    const time = index * step;
    return {time, ...experiment.evaluate(time)};
  });
}
export function spring(mass: number, stiffness: number, amplitude: number): Experiment<{x:number;speed:number;kinetic:number;potential:number}> {
  if (![mass, stiffness, amplitude].every(Number.isFinite) || mass <= 0 || stiffness <= 0 || amplitude < 0) throw new Error('Paramètres du ressort invalides.');
  const omega = Math.sqrt(stiffness / mass);
  return {unit:'s', evaluate: t => {
    const x = amplitude * Math.cos(omega * t);
    const speed = -amplitude * omega * Math.sin(omega * t);
    return {x, speed, kinetic:mass * speed ** 2 / 2, potential:stiffness * x ** 2 / 2};
  }};
}
export function population(initial: number, capacity: number, growth: number): Experiment<{population:number}> {
  if (![initial,capacity,growth].every(Number.isFinite) || initial < 0 || capacity <= 0 || growth < 0) throw new Error('Paramètres de population invalides.');
  return {unit:'jour', evaluate: day => ({population: initial === 0 ? 0 : capacity / (1 + (capacity / initial - 1) * Math.exp(-growth * day))})};
}

export const operations = ['set','add','multiply','print'] as const;
export type Operation = typeof operations[number];
export type Block = {op:Operation;value:number};

export function isProgram(value: unknown): value is Block[] {
  return Array.isArray(value) && value.length <= 32 && value.every(item =>
    item !== null && typeof item === 'object' && operations.includes(item.op) && Number.isFinite(item.value) && Math.abs(item.value) <= 1e6);
}
export function runProgram(blocks: readonly Block[]) {
  if (!isProgram(blocks)) throw new Error('Le programme doit contenir au maximum 32 blocs et des nombres valides.');
  let register = 0;
  return blocks.map((block, i) => {
    if (block.op === 'set') register = block.value;
    if (block.op === 'add') register += block.value;
    if (block.op === 'multiply') register *= block.value;
    if (Math.abs(register) > 1e12 || !Number.isFinite(register)) throw new Error(`Étape ${i+1} : le résultat dépasse la plage de calcul.`);
    return {step:i+1, register, output:block.op === 'print' ? register : null};
  });
}
