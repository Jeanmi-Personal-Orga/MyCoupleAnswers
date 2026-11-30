import type { ReactNode } from 'react';
import * as THREE from 'three';

// Géométries et matériaux partagés : créés une fois, réutilisés par tous les animaux.
export const GEO = {
  sphere: new THREE.SphereGeometry(1, 32, 24),
  cone: new THREE.ConeGeometry(1, 1, 24),
  capsule: new THREE.CapsuleGeometry(1, 1, 8, 16),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 16),
  disc: new THREE.CircleGeometry(1, 40),
};

const materials = new Map<string, THREE.MeshStandardMaterial>();
/** Matériau mat « peluche » par couleur (mis en cache). */
export function mat(color: string, opacity = 1): THREE.MeshStandardMaterial {
  const key = `${color}-${opacity}`;
  let m = materials.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.85,
      metalness: 0,
      transparent: opacity < 1,
      opacity,
    });
    materials.set(key, m);
  }
  return m;
}

type V3 = [number, number, number];

type PartProps = {
  color: string;
  position?: V3;
  scale?: V3 | number;
  rotation?: V3;
  opacity?: number;
};

export function Ball({ color, position, scale = 1, rotation, opacity }: PartProps) {
  return (
    <mesh
      geometry={GEO.sphere}
      material={mat(color, opacity)}
      position={position}
      scale={scale}
      rotation={rotation}
    />
  );
}

export function Cone({ color, position, scale = 1, rotation }: PartProps) {
  return <mesh geometry={GEO.cone} material={mat(color)} position={position} scale={scale} rotation={rotation} />;
}

export function Capsule({ color, position, scale = 1, rotation }: PartProps) {
  return (
    <mesh geometry={GEO.capsule} material={mat(color)} position={position} scale={scale} rotation={rotation} />
  );
}

export function Cylinder({ color, position, scale = 1, rotation }: PartProps) {
  return (
    <mesh geometry={GEO.cylinder} material={mat(color)} position={position} scale={scale} rotation={rotation} />
  );
}

/** Noms des parties animées par la scène (retrouvées avec getObjectByName). */
export const PART = {
  root: 'pet-root',
  head: 'pet-head',
  tail: 'pet-tail',
  earLeft: 'pet-ear-left',
  earRight: 'pet-ear-right',
  eyes: 'pet-eyes',
  tummy: 'pet-tummy',
  legFrontLeft: 'pet-leg-fl',
  legFrontRight: 'pet-leg-fr',
  legBackLeft: 'pet-leg-bl',
  legBackRight: 'pet-leg-br',
} as const;

/** Deux yeux brillants + joues roses, posés à l'avant de la tête (rayon ~0.5). */
export function Face({
  spread = 0.19,
  height = 0.06,
  depth = 0.44,
  eyeSize = 0.075,
  blush = '#F29BAE',
}: {
  spread?: number;
  height?: number;
  depth?: number;
  eyeSize?: number;
  blush?: string;
}) {
  return (
    <>
      <group name={PART.eyes} position={[0, height, depth]}>
        {[-spread, spread].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <Ball color="#2B211C" scale={[eyeSize, eyeSize * 1.15, eyeSize * 0.7]} />
            <Ball color="#FFFFFF" position={[eyeSize * 0.35, eyeSize * 0.4, eyeSize * 0.5]} scale={eyeSize * 0.32} />
          </group>
        ))}
      </group>
      {[-1, 1].map((side) => (
        <Ball
          key={side}
          color={blush}
          opacity={0.7}
          position={[side * (spread + 0.1), height - 0.12, depth - 0.06]}
          scale={[0.08, 0.05, 0.03]}
        />
      ))}
    </>
  );
}

/**
 * Silhouette commune « chibi » : grosse tête, petit corps, 4 pattes.
 * Chaque espèce fournit ses oreilles, son museau, sa queue et ses détails.
 */
export function Quadruped(props: {
  body: string;
  belly: string;
  legs?: string;
  headScale?: V3;
  bodyScale?: V3;
  ears?: { left: ReactNode; right: ReactNode };
  snout?: ReactNode;
  tail?: ReactNode;
  headExtras?: ReactNode;
  face?: Partial<Parameters<typeof Face>[0]>;
}) {
  const { body, belly } = props;
  const legs = props.legs ?? body;
  return (
    <group name={PART.root}>
      {/* corps + ventre : groupe « tummy » que la scène arrondit selon la rondeur */}
      <group name={PART.tummy} position={[0, 0.52, -0.05]}>
        <Ball color={body} scale={props.bodyScale ?? [0.42, 0.38, 0.5]} />
        {/* ventre : bien en avant du corps pour éviter que les surfaces se chevauchent (scintillement) */}
        <Ball color={belly} position={[0, -0.05, 0.35]} scale={[0.27, 0.25, 0.17]} />
      </group>
      {/* pattes : articulées à la hanche (y = 0.3) pour marcher, s'asseoir, lever la patte */}
      {(
        [
          [PART.legFrontLeft, -0.17, 0.22],
          [PART.legFrontRight, 0.17, 0.22],
          [PART.legBackLeft, -0.17, -0.24],
          [PART.legBackRight, 0.17, -0.24],
        ] as const
      ).map(([name, x, z]) => (
        <group key={name} name={name} position={[x, 0.3, z]}>
          <Capsule color={legs} position={[0, -0.14, 0]} scale={[0.1, 0.08, 0.1]} />
        </group>
      ))}
      {/* queue */}
      <group name={PART.tail} position={[0, 0.55, -0.5]}>
        {props.tail}
      </group>
      {/* tête */}
      <group name={PART.head} position={[0, 1.08, 0.16]}>
        <Ball color={body} scale={props.headScale ?? [0.52, 0.47, 0.47]} />
        <group name={PART.earLeft} position={[-0.28, 0.32, -0.02]}>
          {props.ears?.left}
        </group>
        <group name={PART.earRight} position={[0.28, 0.32, -0.02]}>
          {props.ears?.right}
        </group>
        {props.snout}
        {props.headExtras}
        <Face {...props.face} />
      </group>
    </group>
  );
}
