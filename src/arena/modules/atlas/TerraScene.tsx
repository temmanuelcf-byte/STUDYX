import { OrbitControls } from '@react-three/drei';
import { Canvas, useLoader, useThree } from '@react-three/fiber';
import { geoEquirectangular, geoGraticule10, geoPath } from 'd3-geo';
import { useEffect, useMemo, useRef, Suspense, type ReactNode } from 'react';
import { CanvasTexture, SRGBColorSpace, TextureLoader } from 'three';
import { fromSphere, toSphere, type GeoCoordinate } from '../../../modules/exploration-shared/coordinates';
import { explorationDatasets } from '../../../modules/exploration-shared/datasets';
import type { World } from './globeGeometry';
import { globePlaces } from './places';

const guides = geoGraticule10();
const equator = { type: 'LineString' as const, coordinates: Array.from({ length: 181 }, (_, i) => [i * 2 - 180, 0]) };
const textureUrl = explorationDatasets[1].asset.path;

export interface TerraProps {
  world: World;
  camera: GeoCoordinate;
  distance: number;
  selected: GeoCoordinate | null;
  borders: boolean;
  grid: boolean;
  cities: boolean;
  hour: number;
  onLocate: (point: GeoCoordinate) => void;
  onCity: (name: string) => void;
  fallback: ReactNode;
}

function CameraView({ target, distance }: { target: GeoCoordinate; distance: number }) {
  const { camera, invalidate } = useThree();
  const previous = useRef<GeoCoordinate | null>(null);
  useEffect(() => {
    if (previous.current === target) camera.position.setLength(distance);
    else camera.position.set(...toSphere(target, distance));
    previous.current = target;
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [target, camera, distance, invalidate]);
  return null;
}

function EarthSurface(props: TerraProps) {
  const earth = useLoader(TextureLoader, textureUrl);
  earth.colorSpace = SRGBColorSpace;
  const canvas = useMemo(() => {
    const next = document.createElement('canvas');
    next.width = 2048;
    next.height = 1024;
    return next;
  }, []);
  const overlay = useMemo(() => new CanvasTexture(canvas), [canvas]);
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => () => overlay.dispose(), [overlay]);
  useEffect(() => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const projection = geoEquirectangular().scale(canvas.width / (2 * Math.PI)).translate([1024, 512]);
    const path = geoPath(projection, ctx);
    if (props.borders) {
      ctx.beginPath();
      path(props.world);
      ctx.strokeStyle = '#ece4bf';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    if (props.grid) {
      ctx.beginPath();
      path(guides);
      ctx.strokeStyle = '#bcdfff85';
      ctx.lineWidth = .9;
      ctx.stroke();
      ctx.beginPath();
      path(equator);
      ctx.strokeStyle = '#55e6ef';
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }
    overlay.needsUpdate = true;
    invalidate();
  }, [canvas, props.world, props.borders, props.grid, overlay, invalidate]);

  return <>
    <mesh onClick={event => {
      if (event.delta > 5) return;
      event.stopPropagation();
      props.onLocate(fromSphere([event.point.x, event.point.y, event.point.z]));
    }}>
      <sphereGeometry args={[1, 96, 64]} />
      <meshStandardMaterial map={earth} roughness={1} />
    </mesh>
    {(props.borders || props.grid) && <mesh>
      <sphereGeometry args={[1.002, 96, 64]} />
      <meshBasicMaterial map={overlay} transparent depthWrite={false} />
    </mesh>}
    {props.cities && globePlaces.map(place => <mesh key={place.capital} position={toSphere(place, 1.008)} onClick={event => {
      if (event.delta > 5) return;
      event.stopPropagation();
      props.onCity(place.capital);
    }}>
      <sphereGeometry args={[.018, 12, 8]} /><meshBasicMaterial color="#f0ead4" />
    </mesh>)}
    {props.selected && <mesh position={toSphere(props.selected, 1.014)}>
      <sphereGeometry args={[.025, 16, 10]} /><meshBasicMaterial color="#32c4e0" />
    </mesh>}
  </>;
}

export default function TerraScene(props: TerraProps) {
  return <Canvas aria-label="Globe terrestre en trois dimensions" frameloop="demand" dpr={[1, 1.5]}
    camera={{ position: toSphere(props.camera, props.distance), fov: 40 }}
    fallback={props.fallback}>
    <ambientLight intensity={.32} />
    <directionalLight position={toSphere({ lat: 0, lng: (12 - props.hour) * 15 }, 4)} intensity={2.2} />
    <CameraView target={props.camera} distance={props.distance} />
    <Suspense fallback={null}><EarthSurface {...props}/></Suspense>
    <OrbitControls makeDefault enableDamping enablePan={false} minDistance={1.18} maxDistance={8} />
  </Canvas>;
}
