import { OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Color, Object3D, Vector3, type InstancedMesh } from 'three';
import type { Edge, Node, Point } from './engine';
import { nodeColor, nodeSize } from './visual';

export interface SceneProps {
  nodes: readonly Node[];
  edges: readonly Edge[];
  points: ReadonlyMap<string, Point>;
  selected: string;
  select: (id: string) => void;
  hover: (id: string) => void;
  center: Point;
  distance: number;
  angle: number;
  showLinks: boolean;
}

function ViewCamera({ center, distance, angle }: Pick<SceneProps, 'center' | 'distance' | 'angle'>) {
  const { camera, controls, invalidate } = useThree();
  useEffect(() => {
    const target = new Vector3(...center);
    camera.position.copy(target).add(new Vector3(Math.sin(angle) * distance, distance * .12, Math.cos(angle) * distance));
    camera.lookAt(target);
    if (controls && 'target' in controls && controls.target instanceof Vector3) controls.target.copy(target);
    invalidate();
  }, [center, distance, angle, camera, controls, invalidate]);
  return null;
}

function Stars({ nodes, points, selected, select, hover }: SceneProps) {
  const ref = useRef<InstancedMesh>(null);
  const invalidate = useThree(state => state.invalidate);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new Object3D();
    const color = new Color();
    nodes.forEach((node, i) => {
      dummy.position.set(...(points.get(node.id) ?? [0, 0, 0]));
      dummy.scale.setScalar(nodeSize(node) * (node.id === selected ? 1.65 : 1));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(node.id === selected ? '#32c4e0' : nodeColor(node)));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [nodes, points, selected, invalidate]);
  return <instancedMesh key={nodes.length} ref={ref} args={[undefined, undefined, nodes.length]}
    onPointerOver={event => {
      event.stopPropagation();
      if (event.instanceId !== undefined) hover(nodes[event.instanceId]?.id ?? '');
    }} onPointerOut={() => hover('')}
    onClick={event => {
      if (event.delta > 5 || event.instanceId === undefined) return;
      const node = nodes[event.instanceId];
      if (node) { event.stopPropagation(); select(node.id); }
    }}>
    <sphereGeometry args={[1, 10, 8]} />
    <meshBasicMaterial />
  </instancedMesh>;
}

export default function UniverseScene(props: SceneProps) {
  const { edges, points, showLinks, selected } = props;
  const lines = useMemo(() => {
    const ordinary: number[] = [];
    const highlighted: number[] = [];
    for (const edge of edges) {
      const first = points.get(edge.from);
      const second = points.get(edge.to);
      if (!first || !second) continue;
      if (edge.from === selected || edge.to === selected) highlighted.push(...first, ...second);
      else if (showLinks) ordinary.push(...first, ...second);
    }
    return [new Float32Array(ordinary), new Float32Array(highlighted)];
  }, [edges, points, selected, showLinks]);

  return <Canvas aria-label="Graphe tridimensionnel Brain Universe" frameloop="demand" dpr={[1, 1.5]}
    camera={{position: [0, 18, 155], fov: 58, near: .5, far: 650}}>
    <ViewCamera center={props.center} distance={props.distance} angle={props.angle} />
    <OrbitControls makeDefault enableDamping minDistance={4} maxDistance={420} />
    {lines.map((vertices, index) => vertices.length > 0 && <lineSegments key={index} renderOrder={0}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[vertices, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={index === 0 ? '#6d6c9e' : '#32c4e0'} transparent opacity={index === 0 ? .34 : .83} depthWrite={false} />
    </lineSegments>)}
    {props.nodes.length > 0 && <Stars {...props} />}
  </Canvas>;
}
