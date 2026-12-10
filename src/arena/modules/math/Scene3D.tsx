import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, Line, Html } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';

interface SceneProps {
  solid: 'cube' | 'sphere' | 'cone' | 'cylindre' | 'pyramide' | 'plan' | 'surface';
  size: number;
  a: number;
  b: number;
  showGrid: boolean;
  showAxes: boolean;
}

function Surface({ a, b }: { a: number; b: number }) {
  const geometry = useMemo(() => {
    const width = 5;
    const segments = 60;
    const geo = new THREE.PlaneGeometry(width, width, segments, segments);
    const positions = geo.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      // z = a·x + b·y (plan) puis surface sinusoïdale
      const z = Math.sin(x * (1 + a)) * Math.cos(y * (1 + b)) * 0.8;
      positions.setZ(i, z);
    }
    geo.computeVertexNormals();
    return geo;
  }, [a, b]);
  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <meshStandardMaterial color="#7b6cd0" wireframe transparent opacity={0.75} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Solid({ solid, size }: { solid: SceneProps['solid']; size: number }) {
  switch (solid) {
    case 'cube':
      return (
        <mesh position={[0, size / 2, 0]}>
          <boxGeometry args={[size * 2, size * 2, size * 2]} />
          <meshStandardMaterial color="#5b8dd6" transparent opacity={0.35} />
          <lineSegments>
            <edgesGeometry args={[new THREE.BoxGeometry(size * 2, size * 2, size * 2)]} />
            <lineBasicMaterial color="#2f5e9e" />
          </lineSegments>
        </mesh>
      );
    case 'sphere':
      return (
        <mesh position={[0, size, 0]}>
          <sphereGeometry args={[size, 40, 28]} />
          <meshStandardMaterial color="#5b8dd6" transparent opacity={0.4} wireframe />
        </mesh>
      );
    case 'cone':
      return (
        <mesh position={[0, size, 0]}>
          <coneGeometry args={[size, size * 2, 40]} />
          <meshStandardMaterial color="#c98a1f" transparent opacity={0.4} side={THREE.DoubleSide} />
        </mesh>
      );
    case 'cylindre':
      return (
        <mesh position={[0, size, 0]}>
          <cylinderGeometry args={[size, size, size * 2, 40]} />
          <meshStandardMaterial color="#2f9e6e" transparent opacity={0.4} side={THREE.DoubleSide} />
        </mesh>
      );
    case 'pyramide':
      return (
        <mesh position={[0, size, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[size * 1.2, size * 2, 4]} />
          <meshStandardMaterial color="#cf5252" transparent opacity={0.4} side={THREE.DoubleSide} />
        </mesh>
      );
    case 'plan':
      return (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[6, 6]} />
          <meshStandardMaterial color="#5b8dd6" transparent opacity={0.35} side={THREE.DoubleSide} />
        </mesh>
      );
    case 'surface':
      return <Surface a={0.4} b={0.2} />;
    default:
      return null;
  }
}

export default function Scene3D({ solid, size, a, b, showGrid, showAxes }: SceneProps) {
  return (
    <Canvas camera={{ position: [5, 4.5, 6], fov: 45 }} style={{ background: 'transparent' }}>
      <ambientLight intensity={0.85} />
      <directionalLight position={[4, 6, 4]} intensity={1.1} />
      <directionalLight position={[-4, -2, -3]} intensity={0.4} />
      {showGrid && <Grid args={[12, 12]} cellColor="#c9d3e0" sectionColor="#a9b8cc" cellSize={0.5} sectionSize={1} fadeDistance={20} infiniteGrid />}
      {showAxes && (
        <>
          <Line points={[[0, 0, 0], [4, 0, 0]]} color="#cf5252" lineWidth={2} />
          <Line points={[[0, 0, 0], [0, 4, 0]]} color="#2f9e6e" lineWidth={2} />
          <Line points={[[0, 0, 0], [0, 0, 4]]} color="#5b8dd6" lineWidth={2} />
          <Html position={[4.3,0,0]} center><span style={{color:"#cf5252"}}>x</span></Html>
          <Html position={[0,4.3,0]} center><span style={{color:"#2f9e6e"}}>y</span></Html>
          <Html position={[0,0,4.3]} center><span style={{color:"#5b8dd6"}}>z</span></Html>
          {/* Vecteurs 3D */}
          <Line points={[[0, 0, 0], [2, 1.5, 1]]} color="#7b6cd0" lineWidth={2.5} dashed dashScale={12} />
        </>
      )}
      {solid === 'surface' && <Surface a={a} b={b} />}
      {solid !== 'surface' && <Solid solid={solid} size={size} />}
      <OrbitControls enablePan enableZoom enableRotate makeDefault />
    </Canvas>
  );
}
