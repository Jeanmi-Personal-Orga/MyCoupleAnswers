import { useFrame } from '@react-three/fiber/native';
import { useRef } from 'react';
import * as THREE from 'three';

import { Ball, Capsule, Cone, Cylinder, GEO, mat, Ring } from './parts';
import type { PlaceLook } from './place';

// Lieux, paniers et décorations ajoutés à la boutique (le reste est dans place.tsx).
// Fichier autonome : place.tsx l'importe, jamais l'inverse (pas de cycle).

type V3 = [number, number, number];

/** Pyramide à 4 faces (désert). */
const PYRAMID = new THREE.ConeGeometry(1, 1, 4);

/** Petit nombre pseudo-aléatoire stable (même décor à chaque ouverture). */
export function rand(i: number, salt = 1) {
  const x = Math.sin(i * 91.7 + salt * 271.3) * 24634.6345;
  return x - Math.floor(x);
}

export function Patch({ color, scale = 1.25 }: { color: string; scale?: number }) {
  return <mesh geometry={GEO.disc} material={mat(color)} rotation={[-Math.PI / 2, 0, 0]} scale={scale} />;
}

export function Box({
  color,
  at,
  size,
  finish = 'matte',
}: {
  color: string;
  at: V3;
  size: V3;
  finish?: 'matte' | 'glow' | 'gloss';
}) {
  return <mesh geometry={GEO.box} material={mat(color, 1, finish)} position={at} scale={size} />;
}

/** Petites choses qui montent (bulles) ou tombent (pétales, confettis) en boucle. */
export function Drift({
  colors,
  count,
  up = false,
  flat = false,
  size = 0.03,
}: {
  colors: string[];
  count: number;
  up?: boolean;
  flat?: boolean;
  size?: number;
}) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    group.current?.children.forEach((child, i) => {
      const run = (t * (0.18 + rand(i, 3) * 0.14) + rand(i, 4) * 3) % 3;
      child.position.y = up ? run : 3 - run;
      child.position.x = (rand(i, 5) - 0.5) * 6 + Math.sin(t * 0.8 + i) * (flat ? 0.3 : 0.08);
      if (flat) child.rotation.set(Math.sin(t * 1.5 + i) * 0.8, t * 0.6 + i, Math.cos(t * 1.2 + i) * 0.8);
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: count }, (_, i) => (
        <Ball
          key={i}
          color={colors[i % colors.length]}
          finish={up ? 'gloss' : 'matte'}
          opacity={up ? 0.55 : 1}
          position={[0, 0, -0.5 - rand(i, 6) * 3]}
          scale={flat ? [size * 1.3, size * 0.3, size] : size * (0.6 + rand(i, 7))}
        />
      ))}
    </group>
  );
}

export function Pine({
  at,
  size = 1,
  color = '#3F7A4E',
  snow = false,
}: {
  at: V3;
  size?: number;
  color?: string;
  snow?: boolean;
}) {
  return (
    <group position={at} scale={size}>
      <Cylinder color="#6B4A2B" finish="matte" position={[0, 0.15, 0]} scale={[0.07, 0.3, 0.07]} />
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <Cone
            color={color}
            finish="matte"
            position={[0, 0.5 + i * 0.32, 0]}
            scale={[0.5 - i * 0.13, 0.55, 0.5 - i * 0.13]}
          />
          {snow ? (
            <Cone
              color="#FFFFFF"
              finish="matte"
              position={[0, 0.62 + i * 0.32, 0]}
              scale={[0.3 - i * 0.08, 0.3, 0.3 - i * 0.08]}
            />
          ) : null}
        </group>
      ))}
    </group>
  );
}

function Blossom({ at, size = 1 }: { at: V3; size?: number }) {
  const pinks = ['#F6B8CB', '#F9CEDB', '#F29DB8'];
  return (
    <group position={at} scale={size}>
      <Cylinder color="#6E4A3A" finish="matte" position={[0, 0.5, 0]} scale={[0.08, 1, 0.08]} />
      <Cylinder
        color="#6E4A3A"
        finish="matte"
        position={[0.18, 0.95, 0]}
        scale={[0.04, 0.4, 0.04]}
        rotation={[0, 0, -0.8]}
      />
      {Array.from({ length: 7 }, (_, i) => (
        <Ball
          key={i}
          color={pinks[i % 3]}
          finish="matte"
          position={[(rand(i, 21) - 0.5) * 0.9, 1.15 + rand(i, 22) * 0.4, (rand(i, 23) - 0.5) * 0.5]}
          scale={0.28 + rand(i, 24) * 0.12}
        />
      ))}
    </group>
  );
}

function BareTree({ at, size = 1 }: { at: V3; size?: number }) {
  return (
    <group position={at} scale={size}>
      <Cylinder
        color="#2B2230"
        finish="matte"
        position={[0, 0.6, 0]}
        scale={[0.08, 1.2, 0.08]}
        rotation={[0, 0, 0.05]}
      />
      {[-1, 1, -0.5, 0.6].map((s, i) => (
        <Cylinder
          key={i}
          color="#2B2230"
          finish="matte"
          position={[s * 0.2, 0.9 + i * 0.12, 0]}
          scale={[0.03, 0.5, 0.03]}
          rotation={[0, 0, -s * 0.9]}
        />
      ))}
    </group>
  );
}

function Pumpkin({ at, size = 1, glow = false }: { at: V3; size?: number; glow?: boolean }) {
  return (
    <group position={at} scale={size}>
      {[-1, 0, 1].map((s) => (
        <Ball
          key={s}
          color={s ? '#E07A2F' : '#EE8A35'}
          finish="matte"
          position={[s * 0.06, 0.1, 0]}
          scale={[0.1, 0.1, 0.12]}
        />
      ))}
      <Cylinder
        color="#5E7A35"
        finish="matte"
        position={[0, 0.21, 0]}
        scale={[0.015, 0.06, 0.015]}
        rotation={[0, 0, 0.3]}
      />
      {glow ? (
        <>
          {[-1, 1].map((s) => (
            <Cone
              key={s}
              color="#FFD25E"
              finish="glow"
              position={[s * 0.045, 0.13, 0.115]}
              scale={[0.025, 0.03, 0.01]}
            />
          ))}
          <Ball color="#FFD25E" finish="glow" position={[0, 0.07, 0.115]} scale={[0.05, 0.015, 0.01]} />
        </>
      ) : null}
    </group>
  );
}

export function SimpleCloud({ at, size = 1, color = '#FFFFFF' }: { at: V3; size?: number; color?: string }) {
  return (
    <group position={at} scale={size}>
      <Ball color={color} finish="glow" scale={[0.6, 0.35, 0.3]} />
      <Ball color={color} finish="glow" position={[0.45, -0.08, 0]} scale={[0.4, 0.25, 0.25]} />
      <Ball color={color} finish="glow" position={[-0.45, -0.08, 0]} scale={[0.42, 0.26, 0.25]} />
    </group>
  );
}

// ───────────────────────────── Lieux ─────────────────────────────

/** Lieux en intérieur : la brume ne doit pas voiler le mur du fond. */
export const INDOOR = new Set(['salon', 'bibliotheque', 'fete']);

export const MORE_PLACES: Record<string, PlaceLook> = {
  foret: {
    skyTop: '#8CC7E8',
    horizon: '#E3F1E6',
    floor: '#6F9A5A',
    patch: '#8AB372',
    light: { sky: '#F4FBE8', ground: '#6F9A5A', hemi: 1.1, sun: '#FFF2D0', sunI: 1.6, fill: 0.35 },
  },
  montagne: {
    skyTop: '#5E9ED8',
    horizon: '#EAF2FA',
    floor: '#9DBF86',
    patch: '#B4D19E',
    light: { sky: '#FFFFFF', ground: '#9DBF86', hemi: 1.15, sun: '#FFF6E6', sunI: 1.8, fill: 0.35 },
  },
  sakura: {
    skyTop: '#F3BDD0',
    horizon: '#FDF0F4',
    floor: '#BFD9A5',
    patch: '#F7DDE6',
    light: { sky: '#FFF2F6', ground: '#D9C3C9', hemi: 1.15, sun: '#FFEFE8', sunI: 1.6, fill: 0.4 },
  },
  ocean: {
    skyTop: '#0B3F68',
    horizon: '#3FA3C8',
    floor: '#E2CF9C',
    patch: '#EBDDB3',
    light: { sky: '#BFEFFF', ground: '#3F8FB0', hemi: 1.2, sun: '#D8F4FF', sunI: 1.5, fill: 0.5 },
  },
  desert: {
    skyTop: '#6FAEDD',
    horizon: '#FBE4C0',
    floor: '#E7C28A',
    patch: '#EFD2A2',
    light: { sky: '#FFF4E0', ground: '#E7C28A', hemi: 1.15, sun: '#FFE6BC', sunI: 2, fill: 0.35 },
  },
  paris: {
    skyTop: '#9FB3DE',
    horizon: '#FBD9B8',
    floor: '#BDB4A8',
    patch: '#E6DFD3',
    light: { sky: '#FFEBDD', ground: '#BDB4A8', hemi: 1.1, sun: '#FFD9B5', sunI: 1.6, fill: 0.4 },
  },
  bibliotheque: {
    skyTop: '#E9DCC6',
    horizon: '#F3E9D8',
    floor: '#8B5E3C',
    patch: '#B5473A',
    light: { sky: '#FFF1DC', ground: '#B08560', hemi: 1.1, sun: '#FFE7C4', sunI: 1.4, fill: 0.4 },
  },
  halloween: {
    skyTop: '#25143D',
    horizon: '#D9733A',
    floor: '#3E3A2E',
    patch: '#5A4E3A',
    light: { sky: '#E7C6FF', ground: '#4A3A2E', hemi: 1.15, sun: '#FFD2A0', sunI: 1.6, fill: 0.45 },
  },
  aurore: {
    skyTop: '#061024',
    horizon: '#1F4A5E',
    floor: '#D9E4F0',
    patch: '#EEF3F9',
    light: { sky: '#C9F2E6', ground: '#8FA8C0', hemi: 1.1, sun: '#E6F4FF', sunI: 1.5, fill: 0.5 },
  },
  fete: {
    skyTop: '#F9E1EC',
    horizon: '#FCEFF4',
    floor: '#E2C29E',
    patch: '#F6D36B',
    light: { sky: '#FFF2F6', ground: '#E2C29E', hemi: 1.15, sun: '#FFF1E0', sunI: 1.5, fill: 0.45 },
  },
};

/** Décor des nouveaux lieux (null si le lieu n'est pas d'ici). */
export function MoreBackdrop({ id, patch }: { id: string; patch: string }) {
  switch (id) {
    case 'foret':
      return <Forest patch={patch} />;
    case 'montagne':
      return <Mountain patch={patch} />;
    case 'sakura':
      return <Sakura patch={patch} />;
    case 'ocean':
      return <Ocean patch={patch} />;
    case 'desert':
      return <Desert patch={patch} />;
    case 'paris':
      return <Paris patch={patch} />;
    case 'bibliotheque':
      return <Library patch={patch} />;
    case 'halloween':
      return <Halloween patch={patch} />;
    case 'aurore':
      return <Aurora patch={patch} />;
    case 'fete':
      return <Party patch={patch} />;
    default:
      return null;
  }
}

/** Forêt : sapins tout autour, champignons, souche et rayons de soleil. */
function Forest({ patch }: { patch: string }) {
  return (
    <>
      <Patch color={patch} />
      {Array.from({ length: 22 }, (_, i) => {
        const x = -6 + (i % 11) * 1.2 + rand(i, 1) * 0.5;
        const z = -2.6 - Math.floor(i / 11) * 1.6 - rand(i, 2) * 0.6;
        return <Pine key={i} at={[x, 0, z]} size={1.1 + rand(i, 3) * 0.8} color={i % 3 ? '#3F7A4E' : '#356B44'} />;
      })}
      {[-2.2, 2.3].map((x) => (
        <Pine key={x} at={[x, 0, -1.2]} size={0.9} />
      ))}
      {/* souche */}
      <group position={[1.9, 0, -0.6]}>
        <Cylinder color="#8A6343" finish="matte" position={[0, 0.1, 0]} scale={[0.2, 0.2, 0.2]} />
        <Cylinder color="#D8B98A" finish="matte" position={[0, 0.205, 0]} scale={[0.18, 0.01, 0.18]} />
      </group>
      {Array.from({ length: 8 }, (_, i) => {
        const a = rand(i, 4) * Math.PI * 2;
        const r = 1.4 + rand(i, 5) * 0.6;
        return (
          <group key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r * 0.7]} scale={0.6 + rand(i, 6) * 0.5}>
            <Cylinder color="#F3E9D8" finish="matte" position={[0, 0.05, 0]} scale={[0.025, 0.1, 0.025]} />
            <Ball
              color={i % 2 ? '#D9453A' : '#C98A4A'}
              finish="matte"
              position={[0, 0.1, 0]}
              scale={[0.07, 0.04, 0.07]}
            />
          </group>
        );
      })}
      {/* rayons de soleil entre les arbres */}
      {[-1.2, 0.4, 1.6].map((x, i) => (
        <Cylinder
          key={x}
          color="#FFF6D0"
          finish="glow"
          opacity={0.12}
          position={[x, 2, -2.5]}
          scale={[0.25 + i * 0.05, 5, 0.05]}
          rotation={[0, 0, 0.35]}
        />
      ))}
    </>
  );
}

/** Montagne : pics enneigés au loin, alpage fleuri et petit chalet. */
function Mountain({ patch }: { patch: string }) {
  const peaks: [number, number, number][] = [
    [-5, 4.5, -13],
    [-1.5, 6, -15],
    [2.5, 5, -13],
    [6, 4, -12],
  ];
  return (
    <>
      <Patch color={patch} />
      {peaks.map(([x, h, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Cone
            color={i % 2 ? '#7C8796' : '#8A95A4'}
            finish="matte"
            position={[0, h / 2, 0]}
            scale={[h * 0.7, h, h * 0.7]}
          />
          <Cone color="#FFFFFF" finish="matte" position={[0, h * 0.82, 0]} scale={[h * 0.25, h * 0.36, h * 0.25]} />
        </group>
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <Pine
          key={i}
          at={[-4 + i * 1.15 + rand(i, 7) * 0.4, 0, -3.5 - rand(i, 8) * 1.5]}
          size={0.8 + rand(i, 9) * 0.5}
          color="#3B6B4A"
        />
      ))}
      {/* chalet */}
      <group position={[2.3, 0, -2.4]} rotation={[0, -0.4, 0]}>
        <Box color="#9A6A3E" at={[0, 0.3, 0]} size={[0.8, 0.6, 0.6]} />
        <group position={[0, 0.6, 0]}>
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              geometry={GEO.box}
              material={mat('#6B3E2A')}
              position={[s * 0.24, 0.12, 0]}
              rotation={[0, 0, s * -0.6]}
              scale={[0.58, 0.05, 0.75]}
            />
          ))}
        </group>
        <Box color="#FFE8A8" finish="glow" at={[0, 0.3, 0.31]} size={[0.16, 0.16, 0.02]} />
      </group>
      {Array.from({ length: 18 }, (_, i) => {
        const a = rand(i, 10) * Math.PI * 2;
        const r = 1.35 + rand(i, 11) * 0.8;
        return (
          <Ball
            key={i}
            color={['#F6CF4E', '#FFFFFF', '#C9A7F4', '#7FB2E5'][i % 4]}
            finish="matte"
            position={[Math.cos(a) * r, 0.04, Math.sin(a) * r * 0.8]}
            scale={0.035}
          />
        );
      })}
      <SimpleCloud at={[-2.5, 3.6, -9]} size={1.2} />
      <SimpleCloud at={[3, 4.2, -11]} />
    </>
  );
}

/** Cerisiers en fleur : arbres roses, pétales qui tombent, petit étang et lanterne de pierre. */
function Sakura({ patch }: { patch: string }) {
  return (
    <>
      <Patch color={patch} />
      <Blossom at={[-2.2, 0, -2.4]} size={1.3} />
      <Blossom at={[2.3, 0, -2.9]} size={1.5} />
      <Blossom at={[-4, 0, -5]} size={1.6} />
      <Blossom at={[4.2, 0, -5.5]} size={1.7} />
      <Blossom at={[0.4, 0, -6]} size={1.8} />
      {/* étang */}
      <mesh
        geometry={GEO.disc}
        material={mat('#8CC7DE', 1, 'gloss')}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[1.9, 0.005, -0.9]}
        scale={[0.6, 0.4, 1]}
      />
      {[0, 1, 2].map((i) => (
        <Ball
          key={i}
          color="#6FA25D"
          finish="matte"
          position={[1.7 + i * 0.2, 0.01, -0.85 + (i % 2) * 0.12]}
          scale={[0.07, 0.01, 0.07]}
        />
      ))}
      {/* lanterne de pierre */}
      <group position={[-1.9, 0, -0.6]}>
        <Cylinder color="#B9B3A8" finish="matte" position={[0, 0.2, 0]} scale={[0.05, 0.4, 0.05]} />
        <Box color="#FFE6B0" finish="glow" at={[0, 0.45, 0]} size={[0.14, 0.12, 0.14]} />
        <Cone color="#9E978C" finish="matte" position={[0, 0.58, 0]} scale={[0.17, 0.12, 0.17]} />
      </group>
      <Drift colors={['#F6B8CB', '#FBD5E0', '#F29DB8']} count={30} flat size={0.035} />
    </>
  );
}

/** Algues qui ondulent. */
function Seaweed() {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    group.current?.children.forEach((child, i) => {
      child.rotation.z = Math.sin(t * 0.9 + i) * 0.18;
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: 14 }, (_, i) => {
        const x = -3 + (i / 13) * 6 + rand(i, 12) * 0.3;
        const z = -1.6 - rand(i, 13) * 1.4;
        const h = 0.6 + rand(i, 14) * 0.9;
        return (
          <group key={i} position={[x, 0, z]}>
            <Capsule
              color={i % 2 ? '#3E9E6A' : '#2F8A5B'}
              finish="matte"
              position={[0, h / 2, 0]}
              scale={[0.05, h / 2, 0.03]}
            />
          </group>
        );
      })}
    </group>
  );
}

/** Poissons qui font le tour. */
function Fish() {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    group.current?.children.forEach((child, i) => {
      const a = t * (0.25 + i * 0.05) + i * 2;
      const r = 2.2 + i * 0.4;
      child.position.set(Math.cos(a) * r, 1 + i * 0.35, -2.5 + Math.sin(a) * 1.2);
      child.rotation.y = -a;
    });
  });
  return (
    <group ref={group}>
      {['#F29A3E', '#F6CF4E', '#7FB2E5', '#F27A9A'].map((color) => (
        <group key={color}>
          <Ball color={color} finish="gloss" scale={[0.06, 0.06, 0.12]} rotation={[0, Math.PI / 2, 0]} />
          <Cone
            color={color}
            finish="gloss"
            position={[0, 0, -0.13]}
            scale={[0.05, 0.08, 0.02]}
            rotation={[Math.PI / 2, 0, Math.PI / 2]}
          />
        </group>
      ))}
    </group>
  );
}

/** Sous l'eau : sable, coraux, algues qui ondulent, poissons, bulles et rayons de lumière. */
function Ocean({ patch }: { patch: string }) {
  const corals = ['#F27A9A', '#F29A3E', '#C9A7F4', '#F6CF4E', '#F08A6A'];
  return (
    <>
      <Patch color={patch} />
      <Seaweed />
      {Array.from({ length: 10 }, (_, i) => {
        const x = -2.6 + i * 0.6 + rand(i, 15) * 0.3;
        const z = -1.4 - rand(i, 16) * 1.2;
        return (
          <group key={i} position={[x, 0, z]}>
            {[0, 1, 2].map((k) => (
              <Capsule
                key={k}
                color={corals[(i + k) % corals.length]}
                finish="matte"
                position={[(k - 1) * 0.07, 0.12 + k * 0.03, 0]}
                scale={[0.035, 0.12 + k * 0.03, 0.035]}
                rotation={[0, 0, (k - 1) * 0.4]}
              />
            ))}
          </group>
        );
      })}
      {/* coquillages et étoile de mer */}
      <Ball color="#F7D9C4" finish="gloss" position={[1.6, 0.03, 0.3]} scale={[0.08, 0.03, 0.06]} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Capsule
          key={i}
          color="#F08A6A"
          finish="matte"
          position={[-1.5 + Math.cos((i / 5) * Math.PI * 2) * 0.06, 0.02, 0.5 + Math.sin((i / 5) * Math.PI * 2) * 0.06]}
          scale={[0.025, 0.06, 0.015]}
          rotation={[Math.PI / 2, 0, (i / 5) * Math.PI * 2 + Math.PI / 2]}
        />
      ))}
      {[-1.5, 0, 1.4].map((x, i) => (
        <Cylinder
          key={x}
          color="#D8F4FF"
          finish="glow"
          opacity={0.1}
          position={[x, 3, -3]}
          scale={[0.3 + i * 0.08, 7, 0.05]}
          rotation={[0, 0, 0.25]}
        />
      ))}
      <Fish />
      <Drift colors={['#DDF6FF']} count={26} up size={0.03} />
    </>
  );
}

/** Désert : dunes, pyramides au loin, cactus et grand soleil. */
function Desert({ patch }: { patch: string }) {
  return (
    <>
      <Patch color={patch} />
      <Ball color="#E1B678" finish="matte" position={[-5, -1.3, -8]} scale={[5, 2.2, 2.5]} />
      <Ball color="#D9AC6C" finish="matte" position={[4.5, -1.5, -9]} scale={[6, 2.6, 2.5]} />
      {[
        [-1.5, 3.2, -14],
        [1.8, 2.4, -12],
        [4, 1.6, -11],
      ].map(([x, h, z], i) => (
        <mesh
          key={i}
          geometry={PYRAMID}
          material={mat(i % 2 ? '#D6A866' : '#E2B877')}
          position={[x, h / 2, z]}
          rotation={[0, Math.PI / 4, 0]}
          scale={[h * 0.9, h, h * 0.9]}
        />
      ))}
      {[
        [-2, -1.2, 1.1],
        [2.2, -1.6, 0.9],
        [-2.8, -3, 1.3],
      ].map(([x, z, s], i) => (
        <group key={i} position={[x, 0, z]} scale={s}>
          <Capsule color="#5E9E5A" finish="matte" position={[0, 0.4, 0]} scale={[0.12, 0.32, 0.12]} />
          <Capsule color="#5E9E5A" finish="matte" position={[0.17, 0.5, 0]} scale={[0.06, 0.12, 0.06]} />
          <Capsule color="#5E9E5A" finish="matte" position={[-0.16, 0.4, 0]} scale={[0.06, 0.1, 0.06]} />
          <Ball color="#F27A9A" finish="matte" position={[0, 0.82, 0]} scale={0.05} />
        </group>
      ))}
      <Ball color="#FFE3A0" finish="glow" position={[2.8, 3.8, -12]} scale={0.8} />
    </>
  );
}

/** Paris : toits bleus, grande tour en fer au loin, réverbères et table de café. */
function Paris({ patch }: { patch: string }) {
  const iron = '#6B5A4E';
  return (
    <>
      <Patch color={patch} />
      {/* pavés */}
      {Array.from({ length: 30 }, (_, i) => (
        <Box
          key={i}
          color={i % 2 ? '#B0A698' : '#C4BBAE'}
          at={[-3 + (i % 10) * 0.65, -0.002, -1.6 - Math.floor(i / 10) * 0.6]}
          size={[0.6, 0.004, 0.55]}
        />
      ))}
      {/* immeubles */}
      {Array.from({ length: 8 }, (_, i) => {
        const x = -5.5 + i * 1.55;
        const h = 0.9 + rand(i, 17) * 0.5;
        return (
          <group key={i} position={[x, 0, -4.5]}>
            <Box color={i % 2 ? '#EFE3CE' : '#E6D7BD'} at={[0, h / 2, 0]} size={[1.45, h, 0.8]} />
            <Box color="#5D6E8C" at={[0, h + 0.15, 0]} size={[1.45, 0.3, 0.7]} />
            {[0, 1, 2].map((k) =>
              [0].map((r) => (
                <Box
                  key={`${k}${r}`}
                  color="#7E99B8"
                  finish="gloss"
                  at={[-0.45 + k * 0.45, 0.5 + r * 0.6, 0.41]}
                  size={[0.22, 0.32, 0.02]}
                />
              )),
            )}
          </group>
        );
      })}
      {/* la grande tour */}
      <group position={[1.8, 0, -9]} scale={1.3}>
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <Cylinder
              key={`${sx}${sz}`}
              color={iron}
              finish="matte"
              position={[sx * 0.55, 1.4, sz * 0.55]}
              scale={[0.07, 3, 0.07]}
              rotation={[sz * -0.35, 0, sx * 0.35]}
            />
          )),
        )}
        <Box color={iron} at={[0, 1.2, 0]} size={[1.3, 0.1, 1.3]} />
        <Box color={iron} at={[0, 2.8, 0]} size={[0.5, 0.08, 0.5]} />
        <Cone color={iron} finish="matte" position={[0, 4.3, 0]} scale={[0.25, 3, 0.25]} />
        <Cylinder color={iron} finish="matte" position={[0, 6, 0]} scale={[0.02, 0.5, 0.02]} />
      </group>
      {[-2.1, 2.1].map((x) => (
        <group key={x} position={[x, 0, -1.4]}>
          <Cylinder color="#2E3A33" finish="gloss" position={[0, 0.65, 0]} scale={[0.03, 1.3, 0.03]} />
          <Ball color="#FFE8B0" finish="glow" position={[0, 1.35, 0]} scale={[0.09, 0.11, 0.09]} />
        </group>
      ))}
      {/* table de café et sa chaise */}
      <group position={[1.9, 0, -0.3]}>
        <Cylinder color="#2E3A33" finish="matte" position={[0, 0.2, 0]} scale={[0.02, 0.4, 0.02]} />
        <Cylinder color="#F3F1EC" finish="gloss" position={[0, 0.4, 0]} scale={[0.2, 0.02, 0.2]} />
        <Cylinder color="#FFFFFF" finish="gloss" position={[0.05, 0.44, 0]} scale={[0.035, 0.05, 0.035]} />
        <Box color="#C96F4A" at={[0.3, 0.22, 0]} size={[0.18, 0.03, 0.18]} />
      </group>
    </>
  );
}

/** Bibliothèque : étagères de livres, fauteuil, lampe et grande fenêtre. */
function Library({ patch }: { patch: string }) {
  const books = ['#B5473A', '#3F6B8C', '#5E8A5A', '#D9A23B', '#7A5CC9', '#8C5A3C'];
  return (
    <>
      {/* parquet foncé */}
      {Array.from({ length: 14 }, (_, i) => (
        <Box key={i} color={i % 2 ? '#7E5334' : '#8E6040'} at={[-6.5 + i, -0.003, -1]} size={[0.98, 0.004, 12]} />
      ))}
      <Patch color={patch} scale={1.3} />
      <mesh
        geometry={GEO.torus}
        material={mat('#E2B43C')}
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 0.002, 0]}
        scale={[1.15, 1.15, 0.05]}
      />
      <Box color="#E9DCC6" at={[0, 2, -3.2]} size={[18, 4, 0.1]} />
      {/* étagères */}
      {[-3.2, -1.6, 1.6, 3.2].map((x) => (
        <group key={x} position={[x, 0, -3]}>
          <Box color="#6B4429" at={[0, 1.3, 0]} size={[1.5, 2.6, 0.35]} />
          {[0, 1, 2, 3].map((r) =>
            Array.from({ length: 9 }, (_, k) => {
              const h = 0.3 + rand(k + r * 9 + x, 18) * 0.15;
              return (
                <Box
                  key={`${r}${k}`}
                  color={books[(k + r * 2 + Math.round(x)) % books.length]}
                  at={[-0.6 + k * 0.15, 0.3 + r * 0.6 + h / 2, 0.12]}
                  size={[0.12, h, 0.25]}
                />
              );
            }),
          )}
        </group>
      ))}
      {/* fenêtre de nuit entre les étagères */}
      <group position={[0, 1.9, -3.1]}>
        <Box color="#6B4429" at={[0, 0, 0]} size={[1.4, 1.6, 0.06]} />
        <Box color="#33416E" finish="glow" at={[0, 0, 0.02]} size={[1.2, 1.4, 0.04]} />
        <Ball color="#FFF4C8" finish="glow" position={[0.3, 0.35, 0.06]} scale={0.12} />
      </group>
      {/* fauteuil */}
      <group position={[-2, 0, -1.1]} rotation={[0, 0.5, 0]}>
        <Box color="#9A3B33" at={[0, 0.2, 0]} size={[0.7, 0.3, 0.6]} />
        <Box color="#9A3B33" at={[0, 0.55, -0.25]} size={[0.7, 0.6, 0.15]} />
        {[-1, 1].map((s) => (
          <Box key={s} color="#86322B" at={[s * 0.35, 0.4, 0]} size={[0.12, 0.25, 0.6]} />
        ))}
      </group>
      {/* lampe sur pied */}
      <group position={[2.1, 0, -1.2]}>
        <Cylinder color="#3A2A22" finish="gloss" position={[0, 0.7, 0]} scale={[0.025, 1.4, 0.025]} />
        <Cone color="#F3D9A0" finish="glow" position={[0, 1.45, 0]} scale={[0.25, 0.25, 0.25]} />
      </group>
    </>
  );
}

/** Chauves-souris qui volent en rond. */
function Bats() {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    group.current?.children.forEach((child, i) => {
      const a = t * 0.6 + i * 2.1;
      child.position.set(
        Math.cos(a) * (2 + i * 0.5),
        2.2 + i * 0.3 + Math.sin(t * 3 + i) * 0.1,
        -4 + Math.sin(a) * 1.5,
      );
      child.rotation.z = Math.sin(t * 14 + i) * 0.5;
    });
  });
  return (
    <group ref={group}>
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <Ball color="#1A1220" finish="matte" scale={[0.06, 0.05, 0.05]} />
          {[-1, 1].map((s) => (
            <Cone
              key={s}
              color="#1A1220"
              finish="matte"
              position={[s * 0.1, 0.01, 0]}
              scale={[0.04, 0.14, 0.01]}
              rotation={[0, 0, s * -1.6]}
            />
          ))}
        </group>
      ))}
    </group>
  );
}

/** Halloween : lune orange, arbres nus, citrouilles allumées, tombes et chauves-souris. */
function Halloween({ patch }: { patch: string }) {
  return (
    <>
      <Patch color={patch} />
      <Ball color="#FFB36B" finish="glow" position={[-2.4, 3.6, -11]} scale={1.1} />
      <Ball color="#2E1F3E" finish="matte" position={[-5, -1.5, -9]} scale={[5, 2.6, 2]} />
      <Ball color="#24182F" finish="matte" position={[4, -1.7, -10]} scale={[6, 3, 2]} />
      <BareTree at={[-2.3, 0, -2.6]} size={1.3} />
      <BareTree at={[2.6, 0, -3.2]} size={1.5} />
      {[
        [-1.2, -2.2],
        [0.3, -2.6],
        [1.5, -2.1],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, 0, (i - 1) * 0.08]}>
          <Box color="#8C8A94" at={[0, 0.25, 0]} size={[0.32, 0.5, 0.08]} />
          <Cylinder
            color="#8C8A94"
            finish="matte"
            position={[0, 0.5, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.16, 0.08, 0.16]}
          />
        </group>
      ))}
      <Pumpkin at={[-1.7, 0, -0.2]} size={1.3} glow />
      <Pumpkin at={[1.8, 0, -0.6]} glow />
      <Pumpkin at={[1.55, 0, 0.1]} size={0.7} />
      <Bats />
    </>
  );
}

/** Rubans d'aurore qui ondulent et changent d'intensité. */
function AuroraRibbons() {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    group.current?.children.forEach((child, i) => {
      child.position.y = 3.6 + i * 0.5 + Math.sin(t * 0.4 + i * 1.3) * 0.25;
      child.rotation.z = Math.sin(t * 0.25 + i) * 0.12;
    });
  });
  return (
    <group ref={group}>
      {['#6CF2B2', '#8CF5C8', '#B48CF5', '#5FD9E8'].map((color, i) => (
        <group key={color} position={[(i - 1.5) * 1.5, 0, -11 - i]}>
          {Array.from({ length: 6 }, (_, k) => (
            <Capsule
              key={k}
              color={color}
              finish="glow"
              opacity={0.28}
              position={[(k - 2.5) * 1.1, Math.sin(k * 1.4 + i) * 0.35, 0]}
              scale={[0.5, 1.1, 0.05]}
              rotation={[0, 0, 0.2 * Math.cos(k + i)]}
            />
          ))}
        </group>
      ))}
    </group>
  );
}

/** Aurore boréale : neige, sapins sombres, étoiles et voiles de lumière qui dansent. */
function Aurora({ patch }: { patch: string }) {
  return (
    <>
      <Patch color={patch} />
      {Array.from({ length: 50 }, (_, i) => (
        <Ball
          key={i}
          color="#FFF8DC"
          finish="glow"
          position={[(rand(i, 25) - 0.5) * 16, 2 + rand(i, 26) * 5, -12 - rand(i, 27) * 2]}
          scale={0.02 + rand(i, 28) * 0.03}
        />
      ))}
      <AuroraRibbons />
      <Ball color="#C9D6E6" finish="matte" position={[-5, -1.5, -9]} scale={[5, 2.6, 2]} />
      <Ball color="#B9C8DC" finish="matte" position={[4, -1.7, -10]} scale={[6, 3, 2]} />
      {Array.from({ length: 9 }, (_, i) => (
        <Pine
          key={i}
          at={[-4.5 + i * 1.1 + rand(i, 29) * 0.3, 0, -3 - rand(i, 30) * 1.5]}
          size={0.9 + rand(i, 31) * 0.6}
          color="#1F3B3A"
          snow
        />
      ))}
    </>
  );
}

/** Boule à facettes qui tourne. */
function DiscoBall() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.8;
  });
  return (
    <group ref={ref} position={[0, 3, -1.5]}>
      <Ball color="#D8DDE6" finish="gloss" scale={0.3} />
      {Array.from({ length: 12 }, (_, i) => (
        <Ball
          key={i}
          color={i % 2 ? '#FFFFFF' : '#C9E6FF'}
          finish="glow"
          position={[Math.cos(i) * 0.29, Math.sin(i * 2.3) * 0.2, Math.sin(i) * 0.29]}
          scale={0.03}
        />
      ))}
    </group>
  );
}

/** Fête : guirlandes de fanions, ballons, boule à facettes et confettis. */
function Party({ patch }: { patch: string }) {
  const flags = ['#F27A9A', '#F6CF4E', '#7FB2E5', '#8FCB7F', '#C9A7F4'];
  return (
    <>
      {Array.from({ length: 14 }, (_, i) => (
        <Box key={i} color={i % 2 ? '#D9B48C' : '#E2C29E'} at={[-6.5 + i, -0.003, -1]} size={[0.98, 0.004, 12]} />
      ))}
      <Patch color={patch} />
      <mesh
        geometry={GEO.disc}
        material={mat('#F9E7A8')}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.001, 0]}
        scale={1.05}
      />
      <Box color="#F9E1EC" at={[0, 2, -3.2]} size={[18, 4, 0.1]} />
      {/* rayures du mur */}
      {Array.from({ length: 12 }, (_, i) => (
        <Box key={i} color="#F6CFE0" at={[-5.5 + i, 2, -3.14]} size={[0.4, 4, 0.02]} />
      ))}
      {[2.6, 2.0].map((y, row) =>
        Array.from({ length: 14 }, (_, i) => {
          const x = -3.4 + i * 0.52;
          return (
            <Cone
              key={`${row}${i}`}
              color={flags[(i + row) % flags.length]}
              finish="matte"
              position={[x, y - Math.sin((i / 13) * Math.PI) * 0.3, -3.05]}
              scale={[0.16, 0.26, 0.01]}
              rotation={[0, 0, Math.PI]}
            />
          );
        }),
      )}
      {[
        [-2.4, -2.4],
        [2.3, -2.2],
        [-2.9, -1.6],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          {[0, 1, 2].map((k) => (
            <group key={k}>
              <Cylinder
                color="#FFFFFF"
                finish="matte"
                position={[(k - 1) * 0.1, 0.7 + k * 0.1, 0]}
                scale={[0.006, 1.3 + k * 0.2, 0.006]}
              />
              <Ball
                color={flags[(i + k) % flags.length]}
                finish="gloss"
                position={[(k - 1) * 0.12, 1.45 + k * 0.2, 0]}
                scale={[0.17, 0.2, 0.17]}
              />
            </group>
          ))}
        </group>
      ))}
      <DiscoBall />
      <Drift colors={flags} count={34} flat size={0.03} />
    </>
  );
}

// ───────────────────────────── Paniers ─────────────────────────────

/** Les nouveaux paniers (null si le modèle n'est pas d'ici). */
export function MoreBed({ id }: { id: string }) {
  switch (id) {
    case 'niche':
      return (
        <>
          <Ball color="#C96F4A" finish="matte" position={[0, 0.05, 0.05]} scale={[0.5, 0.07, 0.4]} />
          <Ball color="#FFF4E3" finish="matte" position={[0, 0.075, 0.05]} scale={[0.4, 0.04, 0.3]} />
          {/* niche en bois derrière, toit rouge */}
          <group position={[0, 0, -0.42]}>
            <Box color="#C9965E" at={[0, 0.3, 0]} size={[0.8, 0.6, 0.35]} />
            <Box color="#3A2A22" at={[0, 0.24, 0.18]} size={[0.36, 0.4, 0.02]} />
            {[-1, 1].map((s) => (
              <mesh
                key={s}
                geometry={GEO.box}
                material={mat('#C0392B')}
                position={[s * 0.24, 0.72, 0]}
                rotation={[0, 0, s * -0.65]}
                scale={[0.6, 0.05, 0.45]}
              />
            ))}
            <Ball color="#F6CF4E" finish="gloss" position={[0, 0.52, 0.18]} scale={[0.05, 0.03, 0.01]} />
          </group>
        </>
      );
    case 'coquillage':
      return (
        <>
          <Ball color="#F7D9C4" finish="gloss" position={[0, 0.04, 0]} scale={[0.55, 0.06, 0.45]} />
          <Ball color="#FCEAE0" finish="matte" position={[0, 0.07, 0.02]} scale={[0.45, 0.04, 0.35]} />
          {/* coquille Saint-Jacques en éventail derrière */}
          <group position={[0, 0.05, -0.32]} rotation={[-0.35, 0, 0]}>
            {Array.from({ length: 9 }, (_, i) => {
              const a = -1.2 + (i / 8) * 2.4;
              return (
                <Capsule
                  key={i}
                  color={i % 2 ? '#F4BFA8' : '#F9D2C0'}
                  finish="gloss"
                  position={[Math.sin(a) * 0.32, Math.cos(a) * 0.32, 0]}
                  scale={[0.07, 0.3, 0.04]}
                  rotation={[0, 0, -a]}
                />
              );
            })}
          </group>
          <Ball color="#FFFFFF" finish="gloss" position={[0.3, 0.1, 0.22]} scale={0.045} />
        </>
      );
    case 'igloo':
      return (
        <>
          <Ball color="#DDEBF7" finish="matte" position={[0, 0.05, 0.05]} scale={[0.5, 0.06, 0.4]} />
          <group position={[0, 0, -0.42]}>
            <Ball color="#F4F8FC" finish="matte" scale={[0.62, 0.62, 0.42]} />
            {[0.15, 0.32, 0.48].map((y) => (
              <Ring
                key={y}
                color="#D2E0EE"
                finish="matte"
                position={[0, y, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[Math.sqrt(1 - (y / 0.62) ** 2) * 0.62, Math.sqrt(1 - (y / 0.62) ** 2) * 0.42, 0.1]}
              />
            ))}
            <Ball color="#5A7896" finish="matte" position={[0, 0.12, 0.38]} scale={[0.2, 0.22, 0.06]} />
          </group>
        </>
      );
    case 'champignon':
      return (
        <>
          <Ball color="#8FB57A" finish="matte" position={[0, 0.04, 0]} scale={[0.55, 0.05, 0.45]} />
          <Ball color="#F3E9D8" finish="matte" position={[0, 0.07, 0.03]} scale={[0.42, 0.04, 0.32]} />
          <group position={[0, 0, -0.45]}>
            <Cylinder color="#F3E9D8" finish="matte" position={[0, 0.35, 0]} scale={[0.12, 0.7, 0.12]} />
            <Ball color="#D9453A" finish="gloss" position={[0, 0.75, 0.15]} scale={[0.55, 0.28, 0.55]} />
            {Array.from({ length: 7 }, (_, i) => {
              const a = (i / 7) * Math.PI * 2;
              return (
                <Ball
                  key={i}
                  color="#FFFFFF"
                  finish="matte"
                  position={[Math.cos(a) * 0.32, 0.92, 0.15 + Math.sin(a) * 0.32]}
                  scale={[0.07, 0.03, 0.07]}
                />
              );
            })}
            <Ball color="#FFFFFF" finish="matte" position={[0, 1.02, 0.15]} scale={[0.08, 0.03, 0.08]} />
          </group>
        </>
      );
    case 'donut':
      return (
        <>
          <Ring
            color="#D9A066"
            finish="matte"
            position={[0, 0.07, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.5, 0.42, 1.5]}
          />
          <Ring
            color="#F4A7C0"
            finish="gloss"
            position={[0, 0.11, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.5, 0.42, 1.1]}
          />
          {Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * Math.PI * 2 + rand(i, 32);
            return (
              <Capsule
                key={i}
                color={['#FFFFFF', '#7FB2E5', '#F6CF4E', '#8FCB7F'][i % 4]}
                finish="gloss"
                position={[Math.cos(a) * 0.5, 0.17, Math.sin(a) * 0.42]}
                scale={[0.01, 0.025, 0.01]}
                rotation={[Math.PI / 2, 0, a * 3]}
              />
            );
          })}
          <Ball color="#FFF4E3" finish="matte" position={[0, 0.06, 0]} scale={[0.35, 0.04, 0.28]} />
        </>
      );
    case 'nid':
      return (
        <>
          <Ball color="#B98A52" finish="matte" position={[0, 0.04, 0]} scale={[0.58, 0.06, 0.46]} />
          {Array.from({ length: 22 }, (_, i) => {
            const a = (i / 22) * Math.PI * 2;
            return (
              <Capsule
                key={i}
                color={i % 3 ? '#8A6343' : '#A47A4E'}
                finish="matte"
                position={[Math.cos(a) * 0.55, 0.1 + rand(i, 33) * 0.06, Math.sin(a) * 0.43]}
                scale={[0.018, 0.16, 0.018]}
                rotation={[Math.PI / 2, 0, a + 1.2 + rand(i, 34)]}
              />
            );
          })}
          <Ball color="#F2E3C9" finish="matte" position={[0, 0.07, 0]} scale={[0.45, 0.04, 0.34]} />
          {[
            [-0.32, 0.25, '#FFFFFF'],
            [0.35, 0.2, '#F7C9D6'],
          ].map(([x, z, color]) => (
            <Ball
              key={x as number}
              color={color as string}
              finish="gloss"
              position={[x as number, 0.12, z as number]}
              scale={[0.05, 0.035, 0.012]}
              rotation={[0.4, 0.5, 0.6]}
            />
          ))}
        </>
      );
    default:
      return null;
  }
}

// ─────────────────────────── Décorations ───────────────────────────

/** Emplacement fixe de chaque nouvelle décoration (au bord, loin du panier et des autres). */
export const MORE_DECOR_AT: Record<string, [number, number]> = {
  citrouille: [1.35, 0.1],
  globe: [1.5, -0.45],
  cactus: [1.3, 0.72],
  pile_livres: [0.15, 1.2],
  champis: [-0.2, -1.45],
  lanterne: [-1.45, 0.9],
  tourne_disque: [-1.55, 0.3],
  aquarium: [-1.7, -0.5],
  telescope: [-1.6, -1.5],
  fontaine: [-1.9, -2.3],
  bonhomme_neige: [1.5, -1.35],
  parasol: [2.0, -1.9],
  chateau_sable: [0.95, -1.55],
  guirlande: [0, -2.6],
};

/** Les nouvelles décorations (null si l'article n'est pas d'ici). */
export function MoreDecorationModel({ id }: { id: string }) {
  switch (id) {
    case 'citrouille':
      return <Pumpkin at={[0, 0, 0]} size={1.2} glow />;
    case 'globe':
      return (
        <>
          <Cylinder color="#8A6343" finish="matte" position={[0, 0.03, 0]} scale={[0.1, 0.06, 0.1]} />
          <Ring
            color={'#C9A040'}
            finish="gloss"
            position={[0, 0.22, 0]}
            rotation={[0, 0, 0.4]}
            scale={[0.15, 0.15, 0.3]}
          />
          <Ball color="#4F8FD9" finish="gloss" position={[0, 0.22, 0]} scale={0.13} />
          <Ball color="#74C27E" finish="matte" position={[0.05, 0.26, 0.09]} scale={[0.06, 0.05, 0.03]} />
          <Ball color="#74C27E" finish="matte" position={[-0.07, 0.18, 0.08]} scale={[0.05, 0.06, 0.03]} />
        </>
      );
    case 'cactus':
      return (
        <>
          <Cylinder color="#D9784A" finish="matte" position={[0, 0.06, 0]} scale={[0.09, 0.12, 0.09]} />
          <Capsule color="#5E9E5A" finish="matte" position={[0, 0.2, 0]} scale={[0.05, 0.08, 0.05]} />
          <Capsule color="#5E9E5A" finish="matte" position={[0.07, 0.24, 0]} scale={[0.025, 0.04, 0.025]} />
          <Ball color="#F27A9A" finish="matte" position={[0, 0.33, 0]} scale={0.025} />
        </>
      );
    case 'pile_livres':
      return (
        <>
          {['#B5473A', '#3F6B8C', '#D9A23B', '#5E8A5A'].map((color, i) => (
            <Box
              key={color}
              color={color}
              at={[(rand(i, 35) - 0.5) * 0.04, 0.025 + i * 0.05, 0]}
              size={[0.24 - i * 0.02, 0.045, 0.17]}
            />
          ))}
          <Cylinder color="#FFFFFF" finish="gloss" position={[0.02, 0.24, 0]} scale={[0.04, 0.06, 0.04]} />
        </>
      );
    case 'champis':
      return (
        <>
          {[
            [0, 0, 1],
            [0.12, 0.05, 0.7],
            [-0.1, 0.06, 0.6],
          ].map(([x, z, s], i) => (
            <group key={i} position={[x, 0, z]} scale={s}>
              <Cylinder color="#F3E9D8" finish="matte" position={[0, 0.07, 0]} scale={[0.03, 0.14, 0.03]} />
              <Ball color="#D9453A" finish="gloss" position={[0, 0.14, 0]} scale={[0.09, 0.05, 0.09]} />
              <Ball color="#FFFFFF" finish="matte" position={[0.03, 0.18, 0.02]} scale={0.015} />
            </group>
          ))}
        </>
      );
    case 'lanterne':
      return (
        <>
          <Box color="#3A2A22" at={[0, 0.02, 0]} size={[0.14, 0.03, 0.14]} />
          <Box color="#FFD98A" finish="glow" at={[0, 0.12, 0]} size={[0.1, 0.16, 0.1]} />
          <Cone color="#3A2A22" finish="matte" position={[0, 0.25, 0]} scale={[0.1, 0.08, 0.1]} />
          <Ring color="#3A2A22" finish="matte" position={[0, 0.31, 0]} scale={[0.03, 0.03, 0.2]} />
        </>
      );
    case 'tourne_disque':
      return (
        <>
          <Box color="#8A5A3C" at={[0, 0.06, 0]} size={[0.3, 0.12, 0.26]} />
          <Cylinder color="#1E1A1A" finish="gloss" position={[0, 0.125, 0]} scale={[0.11, 0.01, 0.11]} />
          <Cylinder color="#D9455F" finish="matte" position={[0, 0.13, 0]} scale={[0.035, 0.01, 0.035]} />
          <Cylinder
            color="#D8DDE6"
            finish="gloss"
            position={[0.1, 0.14, -0.02]}
            scale={[0.008, 0.12, 0.008]}
            rotation={[Math.PI / 2, 0.6, 0]}
          />
          {/* pavillon */}
          <Cone
            color="#E2B43C"
            finish="gloss"
            position={[-0.08, 0.3, -0.06]}
            scale={[0.1, 0.18, 0.1]}
            rotation={[0.5, 0, 0.6]}
          />
        </>
      );
    case 'aquarium':
      return (
        <>
          <Box color="#8A6343" at={[0, 0.05, 0]} size={[0.36, 0.1, 0.22]} />
          <Box color="#9FD8EA" finish="gloss" at={[0, 0.2, 0]} size={[0.34, 0.2, 0.2]} />
          <Ball color="#F29A3E" finish="gloss" position={[0.05, 0.22, 0.05]} scale={[0.04, 0.025, 0.015]} />
          <Ball color="#F6CF4E" finish="gloss" position={[-0.08, 0.17, 0.02]} scale={[0.03, 0.02, 0.012]} />
          <Capsule color="#3E9E6A" finish="matte" position={[0.12, 0.2, -0.04]} scale={[0.012, 0.06, 0.012]} />
        </>
      );
    case 'telescope':
      return (
        <>
          {[0, 1, 2].map((i) => (
            <Cylinder
              key={i}
              color="#6B4A2B"
              finish="matte"
              position={[Math.cos((i / 3) * Math.PI * 2) * 0.06, 0.15, Math.sin((i / 3) * Math.PI * 2) * 0.06]}
              scale={[0.01, 0.3, 0.01]}
              rotation={[Math.sin((i / 3) * Math.PI * 2) * 0.25, 0, -Math.cos((i / 3) * Math.PI * 2) * 0.25]}
            />
          ))}
          <Cylinder
            color="#3F5FBF"
            finish="gloss"
            position={[0, 0.35, 0.02]}
            scale={[0.045, 0.32, 0.045]}
            rotation={[-0.9, 0, 0]}
          />
          <Cylinder
            color={'#E2B43C'}
            finish="gloss"
            position={[0, 0.47, 0.15]}
            scale={[0.055, 0.04, 0.055]}
            rotation={[-0.9, 0, 0]}
          />
        </>
      );
    case 'fontaine':
      return (
        <>
          <Cylinder color="#D8D2C6" finish="matte" position={[0, 0.06, 0]} scale={[0.32, 0.12, 0.32]} />
          <Cylinder color="#8CC7DE" finish="gloss" position={[0, 0.121, 0]} scale={[0.28, 0.01, 0.28]} />
          <Cylinder color="#D8D2C6" finish="matte" position={[0, 0.25, 0]} scale={[0.05, 0.3, 0.05]} />
          <Cylinder color="#D8D2C6" finish="matte" position={[0, 0.4, 0]} scale={[0.15, 0.05, 0.15]} />
          <Ball color="#BFE6F5" finish="glow" opacity={0.6} position={[0, 0.5, 0]} scale={[0.04, 0.08, 0.04]} />
        </>
      );
    case 'bonhomme_neige':
      return (
        <>
          <Ball color="#FFFFFF" finish="matte" position={[0, 0.14, 0]} scale={0.15} />
          <Ball color="#FFFFFF" finish="matte" position={[0, 0.34, 0]} scale={0.1} />
          {[-1, 1].map((s) => (
            <Ball key={s} color="#1E1A1A" finish="gloss" position={[s * 0.035, 0.37, 0.09]} scale={0.012} />
          ))}
          <Cone
            color="#F29A3E"
            finish="matte"
            position={[0, 0.34, 0.13]}
            scale={[0.02, 0.08, 0.02]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <Ring
            color="#D9455F"
            finish="matte"
            position={[0, 0.26, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.09, 0.09, 0.4]}
          />
          <Cylinder color="#2B2B33" finish="matte" position={[0, 0.47, 0]} scale={[0.07, 0.08, 0.07]} />
          <Cylinder color="#2B2B33" finish="matte" position={[0, 0.43, 0]} scale={[0.11, 0.01, 0.11]} />
        </>
      );
    case 'parasol':
      return (
        <group scale={0.9}>
          <Cylinder
            color="#FFFFFF"
            finish="matte"
            position={[0, 0.55, 0]}
            scale={[0.02, 1.1, 0.02]}
            rotation={[0, 0, 0.1]}
          />
          {Array.from({ length: 8 }, (_, i) => (
            <Cone
              key={i}
              color={i % 2 ? '#FFFFFF' : '#4FA3D9'}
              finish="matte"
              position={[-0.1, 1.12, 0]}
              scale={[0.6, 0.25, 0.6]}
              rotation={[0, (i / 8) * Math.PI * 2, 0.1]}
            />
          ))}
        </group>
      );
    case 'chateau_sable':
      return (
        <>
          <Box color="#E7C28A" at={[0, 0.06, 0]} size={[0.3, 0.12, 0.22]} />
          {[-1, 1].map((s) => (
            <group key={s}>
              <Cylinder color="#E1B878" finish="matte" position={[s * 0.13, 0.13, 0]} scale={[0.05, 0.26, 0.05]} />
              <Cone color="#E1B878" finish="matte" position={[s * 0.13, 0.3, 0]} scale={[0.06, 0.08, 0.06]} />
            </group>
          ))}
          <Cylinder color="#E1B878" finish="matte" position={[0, 0.17, 0]} scale={[0.07, 0.1, 0.07]} />
          <Cylinder color="#FFFFFF" finish="matte" position={[0, 0.3, 0]} scale={[0.005, 0.16, 0.005]} />
          <Cone
            color="#D9455F"
            finish="matte"
            position={[0.025, 0.35, 0]}
            scale={[0.03, 0.05, 0.005]}
            rotation={[0, 0, -Math.PI / 2]}
          />
        </>
      );
    case 'guirlande':
      // guirlande lumineuse tendue entre deux piquets, derrière le tapis
      return (
        <>
          {[-1.6, 1.6].map((x) => (
            <Cylinder key={x} color="#6B4A2B" finish="matte" position={[x, 0.55, 0]} scale={[0.025, 1.1, 0.025]} />
          ))}
          {Array.from({ length: 17 }, (_, i) => {
            const u = i / 16;
            return (
              <Ball
                key={i}
                color={['#FFE08A', '#F6B8CB', '#9FD3E6', '#C9F0B8'][i % 4]}
                finish="glow"
                position={[-1.6 + u * 3.2, 1.05 - Math.sin(u * Math.PI) * 0.3, 0]}
                scale={0.035}
              />
            );
          })}
        </>
      );
    default:
      return null;
  }
}
