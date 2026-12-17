import assert from 'node:assert/strict';
import test from 'node:test';
import { statSync } from 'node:fs';
import { distanceKm, fromSphere, toSphere } from '../src/modules/exploration-shared/coordinates.ts';
import { explorationDatasets } from '../src/modules/exploration-shared/datasets.ts';
import { AU_KM, bodies, bodyRadius, orbitalPoint, solveKepler } from '../src/modules/space/orbits.ts';

test('Atlas : coordonnées 3D inversibles aux deux hémisphères et à l’antiméridien', () => {
  for (const point of [{lat: -17.55, lng: -149.56}, {lat: 48.86, lng: 2.35}, {lat: 80, lng: 179.99}]) {
    const back = fromSphere(toSphere(point, 2));
    assert.ok(Math.abs(back.lat - point.lat) < 1e-10);
    assert.ok(Math.abs(back.lng - point.lng) < 1e-10);
  }
  assert.ok(Math.abs(distanceKm({lat:0,lng:179},{lat:0,lng:-179}) - 222.39) < .02);
});

test('Atlas : les ressources inscrites au registre sont présentes et de la taille documentée', () => {
  for (const dataset of explorationDatasets) if (dataset.asset) {
    assert.equal(statSync(new URL('../public' + dataset.asset.path, import.meta.url)).size, dataset.asset.bytes);
  }
});

test('Space : le solveur satisfait Kepler et les distances restent dans leur ellipse', () => {
  for (const eccentricity of [0, .0167, .206, .85]) for (const mean of [-3, -.8, 0, .7, 3]) {
    const eccentric = solveKepler(mean, eccentricity);
    assert.ok(Math.abs(eccentric - eccentricity * Math.sin(eccentric) - mean) < 1e-10);
  }
  for (const body of bodies) if (body.orbit) {
    const { orbit } = body;
    const [a,e] = orbit.epoch;
    assert.ok(Math.abs(Math.hypot(...orbitalPoint(orbit, 0, 0)) - a * (1 - e)) < 1e-10);
    assert.ok(Math.abs(Math.hypot(...orbitalPoint(orbit, 0, Math.PI)) - a * (1 + e)) < 1e-10);
    assert.equal(bodyRadius(body, 'linear'), body.radiusKm / AU_KM);
  }
  const earth = bodies.find(body => body.id === 'earth');
  const radius = Math.hypot(...orbitalPoint(earth.orbit, 0));
  assert.ok(radius > .98 && radius < .99, radius);
});
