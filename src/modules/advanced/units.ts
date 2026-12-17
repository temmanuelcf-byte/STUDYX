export type LengthUnit = 'nm' | 'µm' | 'm' | 'km' | 'UA';
export const auMetres = 149597870700;
const metresPerUnit: Record<LengthUnit, number> = {'nm':1e-9,'µm':1e-6,'m':1,'km':1000,'UA':auMetres};
export function convertLength(value:number,from:LengthUnit,to:LengthUnit) {
  if(!Number.isFinite(value))throw new Error('Longueur non finie.');
  return value*metresPerUnit[from]/metresPerUnit[to];
}
