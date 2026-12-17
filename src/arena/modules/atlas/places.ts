/** Quelques repères de référence — données factuelles stables (capitales). */
export const CAPITAL_QUIZ = [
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

export const globePlaces = [
  { capital: 'Papeete', country: 'Polynésie française · Tahiti', lat: -17.55, lng: -149.56 },
  ...CAPITAL_QUIZ,
  { capital: 'Dakar', country: 'Sénégal', lat: 14.69, lng: -17.45 },
  { capital: 'Nairobi', country: 'Kenya', lat: -1.29, lng: 36.82 },
  { capital: 'Wellington', country: 'Nouvelle-Zélande', lat: -41.29, lng: 174.78 },
  { capital: 'Buenos Aires', country: 'Argentine', lat: -34.60, lng: -58.38 },
];

export type GlobePlace = (typeof globePlaces)[number];

export const globeChallenges = [
  ['Papeete', 'Canberra', 'Wellington'],
  ['Dakar', 'Le Caire', 'Nairobi'],
  ['Tokyo', 'Pékin', 'Wellington'],
  ['Brasília', 'Washington', 'Buenos Aires'],
  ['Paris', 'Londres', 'Rome'],
];
