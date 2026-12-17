import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { geoArea, geoPath } from 'd3-geo';
import { globeRadius, globeView, homeView, orientWorld, projectionFor, sideOfEquator, visibleOnGlobe } from '../src/arena/modules/atlas/globeGeometry.ts';
import { globeChallenges, globePlaces } from '../src/arena/modules/atlas/places.ts';

test('Globe : la caméra centre le lieu choisi et masque le point opposé', () => {
  const view = { lat: -17.55, lng: -149.56 };
  const projection = projectionFor(view, 1);
  assert.deepEqual(projection([view.lng, view.lat]).map(Math.round), [240, 240]);
  assert.ok(visibleOnGlobe(view, view));
  assert.ok(!visibleOnGlobe(view, { lat: -view.lat, lng: view.lng + 180 }));
  assert.deepEqual(globeView(95, 190), { lat: 89, lng: -170 });
  assert.equal(sideOfEquator(-17.55), 'Hémisphère sud');
  assert.equal(sideOfEquator(0), 'Sur l’équateur');
  assert.equal(projection.scale(), globeRadius);
});

test('Globe : les terres locales occupent une fraction plausible de la sphère', () => {
  const raw = JSON.parse(readFileSync(new URL('../public/geo/world-110m.geojson', import.meta.url)));
  const world = orientWorld(raw);
  assert.equal(world.features.length, raw.features.length);
  const surface = geoArea(world) / (4 * Math.PI);
  assert.ok(surface > .25 && surface < .34, `Fraction terrestre : ${surface}`);
  const path = geoPath(projectionFor(homeView, 1));
  assert.ok(path(world)?.startsWith('M'));
});

test('Globe : les défis ont trois villes distinctes dans le catalogue', () => {
  const listed = new Set(globePlaces.map(item => item.capital));
  for (const challenge of globeChallenges) {
    assert.equal(new Set(challenge).size, 3);
    assert.ok(challenge.every(place => listed.has(place)));
  }
});
