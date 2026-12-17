import { OrbitControls, Line } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { bodies, bodyPoint, bodyRadius, orbitalPoint, visualPoint, type Scale } from './orbits';

export function SolarDiagram({ days, scale, selected, select, orbits }: SceneProps) {
  return <svg className="sx-explore-diagram" viewBox="-35 -35 70 70" role="group" aria-label="Vue de dessus du système solaire">
    {orbits && scale !== 'sizes' && bodies.map(body => {
      const orbit = body.orbit;
      if (!orbit) return null;
      const points = Array.from({ length: 97 }, (_, i) => visualPoint(orbitalPoint(orbit, days, Math.PI * i / 48), scale));
      return <polyline key={body.id} points={points.map(([x, , z]) => `${x},${z}`).join(' ')} fill="none" stroke="#516387" strokeWidth=".08" />;
    })}
    {bodies.map(body => {
      const [x, , z] = bodyPoint(body, days, scale);
      return <circle key={body.id} cx={x} cy={z} r={bodyRadius(body, scale)} fill={body.color}
        stroke={selected === body.id ? '#32c4e0' : undefined} strokeWidth=".16" onClick={() => select(body.id)} />;
    })}
  </svg>;
}

export interface SceneProps {
  days: number;
  scale: Scale;
  selected: string;
  select: (id: string) => void;
  orbits: boolean;
  angle: number;
}

function ResetCamera({ angle }: { angle: number }) {
  const { camera, invalidate } = useThree();
  useEffect(() => {
    camera.position.set(Math.sin(angle) * 37, 49, Math.cos(angle) * 37);
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [angle, camera, invalidate]);
  return null;
}

export default function SolarScene(props: SceneProps) {
  const { days, scale, selected, select, orbits } = props;
  const paths = useMemo(() => bodies.map(body => {
    const orbit = body.orbit;
    return orbit && Array.from({ length: 129 }, (_, i) => visualPoint(orbitalPoint(orbit, 0, Math.PI * i / 64), scale));
  }), [scale]);

  return <Canvas aria-label="Système solaire en trois dimensions" frameloop="demand" dpr={[1, 1.5]}
    camera={{ position: [0, 49, 37], fov: 57, near: .001, far: 400 }}
    fallback={<SolarDiagram {...props} />}>
    <ResetCamera angle={props.angle} />
    <ambientLight intensity={.6} />
    <pointLight intensity={6} decay={0} />
    {orbits && scale !== 'sizes' && paths.map((path, i) => path &&
      <Line key={bodies[i].id} points={path} color={bodies[i].id === selected ? '#32c4e0' : '#596887'} lineWidth={.75} />)}
    {bodies.map(body => <group key={body.id} position={bodyPoint(body, days, scale)}>
      <mesh onClick={event => {
        if (event.delta <= 4) { event.stopPropagation(); select(body.id); }
      }}>
        <sphereGeometry args={[bodyRadius(body, scale), 32, 24]} />
        <meshStandardMaterial color={body.color} roughness={.9} emissive={body.color}
          emissiveIntensity={body.id === 'sun' ? .92 : selected === body.id ? .38 : .05} />
      </mesh>
    </group>)}
    <OrbitControls makeDefault enableDamping minDistance={.15} maxDistance={185} />
  </Canvas>;
}
