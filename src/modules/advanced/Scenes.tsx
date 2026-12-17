import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useEffect, useMemo, type ReactNode } from 'react';
import { BufferGeometry, Float32BufferAttribute, DoubleSide } from 'three';
import type { Point3 } from './engine';

function Scene({children}: {children:ReactNode}) {
  return <Canvas frameloop="demand" dpr={[1,1.5]} camera={{position:[4,3,6],fov:48}}>
    <ambientLight intensity={1.1}/><directionalLight position={[3,5,6]} intensity={1.7}/>
    {children}<OrbitControls makeDefault enableDamping minDistance={2} maxDistance={18}/>
  </Canvas>;
}
export type Organ = 'trachea' | 'lungs' | 'diaphragm';
export function AnatomyScene({volume,selected,select,isolated}: {volume:number;selected:Organ;select:(id:Organ)=>void;isolated:boolean}) {
  const factor=1+volume*.17;
  const color=(id:Organ,base:string)=>selected===id?'#32c4e0':base;
  return <Scene>
    {(!isolated || selected==='trachea') && <group onClick={event => { if (event.delta < 5) {event.stopPropagation();select('trachea');} }}>
      <mesh position={[0,1.52,0]}><cylinderGeometry args={[.15,.18,1,24]}/><meshStandardMaterial color={color('trachea','#e3c9b0')}/></mesh>
      {[-1,1].map(side=><mesh key={side} position={[side*.19,.92,0]} rotation={[0,0,side*.8]}>
        <cylinderGeometry args={[.115,.11,.5,20]}/><meshStandardMaterial color={color('trachea','#e3c9b0')}/>
      </mesh>)}
    </group>}
    {(!isolated || selected==='lungs') && [-1,1].map(side=><mesh key={side} position={[side*.67*factor,.04,0]} scale={[.52*factor,.93*factor,.48*factor]}
      onClick={event=>{if(event.delta<5){event.stopPropagation();select('lungs');}}}>
      <sphereGeometry args={[1,40,28]}/><meshStandardMaterial color={color('lungs','#ca8196')} roughness={.8}/>
    </mesh>)}
    {(!isolated || selected==='diaphragm') && <mesh position={[0,-.94-volume*.2,0]} scale={[1.3,.16,.71]}
      onClick={event=>{if(event.delta<5){event.stopPropagation();select('diaphragm');}}}>
      <sphereGeometry args={[1,32,18]}/><meshStandardMaterial color={color('diaphragm','#9676c0')}/>
    </mesh>}
  </Scene>;
}

export function DimensionScene({points}: {points:readonly Point3[]}) {
  const face=useMemo(()=>{
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',new Float32BufferAttribute(points.flatMap(point=>[...point]),3));
    geometry.computeVertexNormals();
    return geometry;
  },[points]);
  useEffect(()=>()=>face.dispose(),[face]);
  return <Scene><gridHelper args={[12,12,'#657499','#333955']}/>
    <mesh geometry={face}><meshStandardMaterial color="#8565e5" side={DoubleSide} transparent opacity={.78}/></mesh>
    {points.map((point,index)=><mesh key={index} position={[...point]}>
      <sphereGeometry args={[.12,18,14]}/><meshStandardMaterial color={index===2?'#32c4e0':'#dfccb2'}/>
    </mesh>)}
  </Scene>;
}
