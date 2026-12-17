import { geoArea, geoDistance, geoOrthographic } from 'd3-geo';
import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson';

export type View = { lat: number; lng: number };
export type World = FeatureCollection<Polygon | MultiPolygon>;

export const homeView: View = { lat: -12, lng: -150 };
export const globeSize = 480;
export const globeRadius = 215;

export function globeView(lat: number, lng: number): View {
  return { lat: Math.max(-89, Math.min(89, lat)), lng: ((lng + 180) % 360 + 360) % 360 - 180 };
}

export function projectionFor(view: View, zoom: number) {
  return geoOrthographic()
    .translate([globeSize / 2, globeSize / 2])
    .rotate([-view.lng, -view.lat])
    .scale(globeRadius * zoom)
    .clipAngle(90)
    .precision(0.65);
}

export function visibleOnGlobe(view: View, point: View) {
  return geoDistance([view.lng, view.lat], [point.lng, point.lat]) < Math.PI / 2;
}

export function sideOfEquator(lat: number) {
  return lat === 0 ? 'Sur l’équateur' : lat > 0 ? 'Hémisphère nord' : 'Hémisphère sud';
}

/** D3 reads outer rings clockwise for the small spherical polygons in this atlas. */
export function orientWorld(data: World): World {
  return {
    ...data,
    features: data.features.map(feature => {
      const geometry = feature.geometry;
      if (geometry.type === 'Polygon') {
        return geoArea(geometry) <= 2 * Math.PI ? feature : {
          ...feature, geometry: { ...geometry, coordinates: geometry.coordinates.map(ring => [...ring].reverse()) },
        };
      }
      const coordinates = geometry.coordinates.map(polygon =>
        geoArea({ type: 'Polygon', coordinates: polygon }) <= 2 * Math.PI
          ? polygon : polygon.map(ring => [...ring].reverse()));
      return { ...feature, geometry: { ...geometry, coordinates } };
    }),
  };
}
