export interface Dataset {
  id: string;
  version: string;
  name: string;
  provider: string;
  source: string;
  attribution: string;
  rights: string;
  coverage: string;
  resolution: string;
  limitations: string;
  asset?: { path: string; bytes: number };
}

export const explorationDatasets = [
  {
    id: 'natural-earth-admin0', version: 'studyx-110m-v1', name: 'Contours administratifs Natural Earth',
    provider: 'Natural Earth', source: 'https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/',
    attribution: 'Made with Natural Earth', rights: 'Domaine public',
    coverage: 'Monde', resolution: '1:110 M', limitations: 'Contours généralisés. Point de vue géopolitique du fichier source. Les petites îles peuvent manquer.',
    asset: { path: '/geo/world-110m.geojson', bytes: 258019 },
  },
  {
    id: 'blue-marble-200401', version: '200401-2048-v1', name: 'Blue Marble: Next Generation',
    provider: 'NASA Earth Observatory', source: 'https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/',
    attribution: 'NASA Earth Observatory, Reto Stöckli', rights: 'Réutilisation éducative avec attribution selon les règles NASA et le crédit de la fiche',
    coverage: 'Monde · janvier 2004', resolution: '2048 × 1024 px',
    limitations: 'Mosaïque de surface historique. Pas d’altitudes géométriques ni de météo actuelle.',
    asset: { path: '/exploration/earth-blue-marble.jpg', bytes: 198176 },
  },
  {
    id: 'jpl-approximate-1800-2050', version: 'table1-v1', name: 'Approximate positions of the planets',
    provider: 'NASA/JPL Solar System Dynamics', source: 'https://ssd.jpl.nasa.gov/planets/approx_pos.html',
    attribution: 'NASA/JPL Solar System Dynamics, Table 1', rights: 'Valeurs factuelles numériques, source attribuée',
    coverage: 'Table 1800–2050, interface 2000–2049', resolution: 'Éléments moyens et taux séculaires',
    limitations: 'Calcul approximatif, pas d’éphémérides Horizons. Terre représentée par le barycentre Terre–Lune.',
  },
] as const satisfies readonly Dataset[];
