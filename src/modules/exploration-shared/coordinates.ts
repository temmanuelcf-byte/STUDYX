export type GeoCoordinate = { lat: number; lng: number };
export type Cartesian = readonly [number, number, number];
const radians = Math.PI / 180;

export function toSphere(point: GeoCoordinate, radius = 1): [number, number, number] {
  const lat = point.lat * radians;
  const lng = point.lng * radians;
  return [radius * Math.cos(lat) * Math.cos(lng), radius * Math.sin(lat), -radius * Math.cos(lat) * Math.sin(lng)];
}

export function fromSphere([x, y, z]: Cartesian): GeoCoordinate {
  return { lat: Math.atan2(y, Math.hypot(x, z)) / radians, lng: Math.atan2(-z, x) / radians };
}

export function distanceKm(a: GeoCoordinate, b: GeoCoordinate) {
  const halfLat = Math.sin((b.lat - a.lat) * radians / 2);
  const halfLng = Math.sin((b.lng - a.lng) * radians / 2);
  const term = halfLat ** 2 + Math.cos(a.lat * radians) * Math.cos(b.lat * radians) * halfLng ** 2;
  return 6371.0088 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, term))));
}
