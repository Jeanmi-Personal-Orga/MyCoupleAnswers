import { useFrame } from '@react-three/fiber/native';
import { useRef } from 'react';
import * as THREE from 'three';

import { Ball, Capsule, Cone, Cylinder, GEO, mat, Ring } from './parts';
import type { PlaceLook } from './place';
import { Box, Drift, Patch, rand, SimpleCloud } from './scenes';

// Troisième fournée de la boutique : lieux, paniers et décos (place.tsx l'importe, jamais l'inverse).

/** Lieux d'ici qui sont en intérieur (pas de brume sur le mur du fond). */
export const EXTRA_INDOOR = ['cuisine'];

export const EXTRA_PLACES: Record<string, PlaceLook> = {
  jungle: {
    skyTop: '#7CC0A8',
    horizon: '#DDF0D6',
    floor: '#5E8F4A',
    patch: '#7BAA5E',
    light: { sky: '#F0FFE6', ground: '#4E7F3C', hemi: 1.15, sun: '#FFF4CC', sunI: 1.6, fill: 0.4 },
  },
  nuages: {
    skyTop: '#7DB8F0',
    horizon: '#F3F8FF',
    floor: '#FFFFFF',
    patch: '#E3EEFC',
    light: { sky: '#FFFFFF', ground: '#E6EEFA', hemi: 1.1, sun: '#FFF6E8', sunI: 1.5, fill: 0.45 },
  },
  fete_foraine: {
    skyTop: '#3B2E6E',
    horizon: '#F2A27A',
    floor: '#B89A78',
    patch: '#D8BE98',
    light: { sky: '#FFE2D0', ground: '#8A6E58', hemi: 1.15, sun: '#FFD9B0', sunI: 1.6, fill: 0.45 },
  },
  cuisine: {
    skyTop: '#F4EEE4',
    horizon: '#FAF6EF',
    floor: '#E9E2D6',
    patch: '#9FC7B4',
    light: { sky: '#FFF8EE', ground: '#E0D6C6', hemi: 1.1, sun: '#FFF3E2', sunI: 1.4, fill: 0.45 },
  },
  pluie: {
    skyTop: '#8394A6',
    horizon: '#D3DBE3',
    floor: '#7F9A72',
    patch: '#93AD86',
    light: { sky: '#E6EEF6', ground: '#7F9A72', hemi: 1.15, sun: '#EAF0F6', sunI: 1.2, fill: 0.5 },
  },
  volcan: {
    skyTop: '#3A2230',
    horizon: '#E06A3A',
    floor: '#5A4A40',
    patch: '#76644F',
    light: { sky: '#FFD2B8', ground: '#5A3A30', hemi: 1.15, sun: '#FFC08A', sunI: 1.7, fill: 0.45 },
  },
};

export function ExtraBackdrop({ id, patch }: { id: string; patch: string }) {
  switch (id) {
    case 'jungle':
      return <Jungle patch={patch} />;
    case 'nuages':
      return <Clouds patch={patch} />;
    case 'fete_foraine':
      return <Fair patch={patch} />;
    case 'cuisine':
      return <Kitchen patch={patch} />;
    case 'pluie':
      return <Rain patch={patch} />;
    case 'volcan':
      return <Volcano patch={patch} />;
    default:
      return null;
  }
}

/** Grande feuille tropicale. */
function Leaf({
  at,
  angle,
  size = 1,
  color = '#3E8E4A',
}: {
  at: [number, number, number];
  angle: number;
  size?: number;
  color?: string;
}) {
  return (
    <group position={at} rotation={[0, angle, 0]} scale={size}>
      <Capsule
        color={color}
        finish="matte"
        position={[0, 0.35, 0.25]}
        scale={[0.16, 0.35, 0.03]}
        rotation={[1.0, 0, 0]}
      />
      <Cylinder
        color="#5E7F35"
        finish="matte"
        position={[0, 0.18, 0.05]}
        scale={[0.015, 0.4, 0.015]}
        rotation={[0.4, 0, 0]}
      />
    </group>
  );
}

function Palm({ at, size = 1 }: { at: [number, number, number]; size?: number }) {
  return (
    <group position={at} scale={size}>
      {Array.from({ length: 8 }, (_, i) => (
        <Ball
          key={i}
          color={i % 2 ? '#8A6343' : '#9A7050'}
          finish="matte"
          position={[i * 0.015, 0.12 + i * 0.22, 0]}
          scale={[0.1, 0.13, 0.1]}
        />
      ))}
      {Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2;
        return (
          <Capsule
            key={i}
            color={i % 2 ? '#3E8E4A' : '#4FA35A'}
            finish="matte"
            position={[0.12 + Math.cos(a) * 0.5, 1.8, Math.sin(a) * 0.5]}
            scale={[0.14, 0.42, 0.03]}
            rotation={[Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2]}
          />
        );
      })}
    </group>
  );
}

/** Jungle : palmiers, feuilles géantes, lianes, fleurs exotiques et un perroquet. */
function Jungle({ patch }: { patch: string }) {
  return (
    <>
      <Patch color={patch} />
      {Array.from({ length: 9 }, (_, i) => (
        <Palm
          key={i}
          at={[-5 + i * 1.25 + rand(i, 41) * 0.4, 0, -3 - rand(i, 42) * 2.5]}
          size={1 + rand(i, 43) * 0.6}
        />
      ))}
      {Array.from({ length: 18 }, (_, i) => (
        <Leaf
          key={i}
          at={[-3 + (i / 17) * 6 + rand(i, 44) * 0.3, 0, -1.6 - rand(i, 45) * 0.8]}
          angle={(rand(i, 46) - 0.5) * 2}
          size={0.9 + rand(i, 47) * 0.8}
          color={i % 3 ? '#3E8E4A' : '#2F7A3E'}
        />
      ))}
      {/* lianes */}
      {[-1.4, 0.3, 1.7].map((x, i) => (
        <Capsule key={x} color="#4F7F35" finish="matte" position={[x, 2.6, -2.6]} scale={[0.02, 0.9 + i * 0.2, 0.02]} />
      ))}
      {Array.from({ length: 10 }, (_, i) => {
        const a = rand(i, 48) * Math.PI * 2;
        const r = 1.35 + rand(i, 49) * 0.6;
        return (
          <group key={i} position={[Math.cos(a) * r, 0.12, Math.sin(a) * r * 0.75]}>
            <Cone
              color={i % 2 ? '#E2453C' : '#F29A3E'}
              finish="matte"
              scale={[0.05, 0.1, 0.05]}
              rotation={[0.3, 0, 0.3]}
            />
            <Ball color="#F6CF4E" finish="matte" position={[0, 0.04, 0]} scale={0.015} />
          </group>
        );
      })}
      {/* perroquet sur une branche */}
      <group position={[2.1, 1.6, -2.2]}>
        <Cylinder color="#6B4A2B" finish="matte" scale={[0.02, 0.6, 0.02]} rotation={[0, 0, Math.PI / 2]} />
        <Ball color="#E2453C" finish="gloss" position={[0, 0.12, 0]} scale={[0.07, 0.1, 0.07]} />
        <Ball color="#E2453C" finish="gloss" position={[0, 0.24, 0.02]} scale={0.05} />
        <Cone
          color="#F6CF4E"
          finish="gloss"
          position={[0, 0.23, 0.07]}
          scale={[0.02, 0.04, 0.02]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Ball color="#3F7FBF" finish="gloss" position={[0.05, 0.1, -0.02]} scale={[0.02, 0.07, 0.05]} />
        <Capsule
          color="#3F7FBF"
          finish="gloss"
          position={[0, -0.02, -0.06]}
          scale={[0.02, 0.09, 0.02]}
          rotation={[-0.4, 0, 0]}
        />
      </group>
    </>
  );
}

/** Île dans les nuages : sol de nuage, îlots flottants et arc-en-ciel. */
function Clouds({ patch }: { patch: string }) {
  return (
    <>
      <Patch color={patch} />
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const r = 1.6 + rand(i, 50) * 0.6;
        return (
          <SimpleCloud
            key={i}
            at={[Math.cos(a) * r, 0.05, Math.sin(a) * r * 0.8 - 0.4]}
            size={0.5 + rand(i, 51) * 0.4}
          />
        );
      })}
      {['#E5675F', '#F0B04F', '#F6D97A', '#74C27E', '#4F8FD9', '#9B7AD9'].map((color, i) => (
        <mesh
          key={color}
          geometry={GEO.torus}
          material={mat(color, 0.85, 'glow')}
          position={[0, 0, -7]}
          scale={[4 - i * 0.3, 4 - i * 0.3, 1.5]}
        />
      ))}
      {/* îlots flottants */}
      {[
        [-2.8, 2.2, -5],
        [3, 2.8, -6],
      ].map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          <Cone
            color="#8A6343"
            finish="matte"
            position={[0, -0.25, 0]}
            scale={[0.6, 0.6, 0.6]}
            rotation={[Math.PI, 0, 0]}
          />
          <Cylinder color="#8FCB7F" finish="matte" scale={[0.62, 0.08, 0.62]} />
          <Cylinder color="#8A6343" finish="matte" position={[0.1, 0.3, 0]} scale={[0.04, 0.6, 0.04]} />
          <Ball color="#F4A7C0" finish="matte" position={[0.1, 0.7, 0]} scale={0.25} />
        </group>
      ))}
      <SimpleCloud at={[-1.5, 3.5, -9]} size={1.4} />
      <SimpleCloud at={[2.2, 4, -10]} size={1.1} />
    </>
  );
}

/** Grande roue qui tourne doucement, nacelles qui restent droites. */
function FerrisWheel() {
  const wheel = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = wheel.current;
    if (!g) return;
    g.rotation.z = clock.elapsedTime * 0.25;
    g.children.forEach((child) => {
      if (child.userData.cabin) child.rotation.z = -g.rotation.z;
    });
  });
  const colors = ['#E2453C', '#F6CF4E', '#4F8FD9', '#8FCB7F', '#C9A7F4', '#F29A3E'];
  return (
    <group position={[2.6, 2.4, -7]}>
      {[-1, 1].map((s) => (
        <Cylinder
          key={s}
          color="#E9E4F0"
          finish="matte"
          position={[s * 0.8, -1.2, 0]}
          scale={[0.06, 2.6, 0.06]}
          rotation={[0, 0, s * -0.32]}
        />
      ))}
      <group ref={wheel}>
        <mesh geometry={GEO.torus} material={mat('#FFFFFF', 1, 'glow')} scale={[1.8, 1.8, 0.6]} />
        {colors.map((color, i) => {
          const a = (i / colors.length) * Math.PI * 2;
          return (
            <group key={color}>
              <Cylinder
                color="#E9E4F0"
                finish="matte"
                position={[Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0]}
                scale={[0.02, 1.8, 0.02]}
                rotation={[0, 0, a + Math.PI / 2]}
              />
              <group position={[Math.cos(a) * 1.8, Math.sin(a) * 1.8, 0]} userData={{ cabin: true }}>
                <Ball color={color} finish="gloss" position={[0, -0.2, 0]} scale={[0.2, 0.16, 0.16]} />
              </group>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/** Fête foraine au crépuscule : grande roue, chapiteaux rayés et guirlandes. */
function Fair({ patch }: { patch: string }) {
  const lights = ['#FFE08A', '#F6B8CB', '#9FD3E6'];
  return (
    <>
      <Patch color={patch} />
      <FerrisWheel />
      {[
        [-2.6, -3, '#E2453C'],
        [-0.6, -4, '#4F8FD9'],
      ].map(([x, z, color], i) => (
        <group key={i} position={[x as number, 0, z as number]}>
          <Cylinder color="#FFFFFF" finish="matte" position={[0, 0.5, 0]} scale={[0.9, 1, 0.9]} />
          {Array.from({ length: 8 }, (_, k) => (
            <Box
              key={k}
              color={color as string}
              at={[Math.cos((k / 8) * Math.PI * 2) * 0.88, 0.5, Math.sin((k / 8) * Math.PI * 2) * 0.88]}
              size={[0.25, 1, 0.04]}
            />
          ))}
          <Cone color={color as string} finish="matte" position={[0, 1.4, 0]} scale={[1.05, 0.8, 1.05]} />
          <Cone
            color="#F6CF4E"
            finish="matte"
            position={[0.05, 1.95, 0]}
            scale={[0.08, 0.2, 0.02]}
            rotation={[0, 0, -Math.PI / 2]}
          />
        </group>
      ))}
      {Array.from({ length: 24 }, (_, i) => {
        const u = i / 23;
        return (
          <Ball
            key={i}
            color={lights[i % 3]}
            finish="glow"
            position={[-3 + u * 6, 2.2 - Math.sin(u * Math.PI) * 0.5, -2.2]}
            scale={0.045}
          />
        );
      })}
      {[-3, 3].map((x) => (
        <Cylinder key={x} color="#6B4A2B" finish="matte" position={[x, 1.1, -2.2]} scale={[0.04, 2.2, 0.04]} />
      ))}
      {/* stand de barbe à papa */}
      <group position={[2, 0, -1.4]}>
        <Box color="#F4A7C0" at={[0, 0.3, 0]} size={[0.6, 0.6, 0.4]} />
        <Box color="#FFFFFF" at={[0, 0.85, 0]} size={[0.7, 0.08, 0.5]} />
        <Ball color="#F9CEDB" finish="matte" position={[0.1, 0.75, 0]} scale={0.12} />
        <Ball color="#C9E6FF" finish="matte" position={[-0.15, 0.75, 0.05]} scale={0.1} />
      </group>
    </>
  );
}

/** Cuisine : carrelage en damier, plan de travail, four, frigo et casseroles suspendues. */
function Kitchen({ patch }: { patch: string }) {
  return (
    <>
      {Array.from({ length: 64 }, (_, i) => {
        const x = -4 + (i % 16) * 0.55;
        const z = -3 + Math.floor(i / 16) * 0.55;
        return (
          <Box
            key={i}
            color={(i + Math.floor(i / 16)) % 2 ? '#F4EFE6' : '#C9D6CF'}
            at={[x, -0.002, z]}
            size={[0.55, 0.004, 0.55]}
          />
        );
      })}
      <Patch color={patch} scale={1.2} />
      <Box color="#F4EEE4" at={[0, 2, -3.2]} size={[18, 4, 0.1]} />
      {/* crédence en petits carreaux */}
      {Array.from({ length: 30 }, (_, i) => (
        <Box
          key={i}
          color={i % 2 ? '#DCE9F2' : '#FFFFFF'}
          at={[-3.5 + (i % 15) * 0.5, 1.15 + Math.floor(i / 15) * 0.3, -3.13]}
          size={[0.48, 0.28, 0.02]}
        />
      ))}
      {/* plan de travail */}
      <Box color="#9FC7B4" at={[0, 0.45, -2.85]} size={[7, 0.9, 0.6]} />
      <Box color="#EDE6DA" at={[0, 0.92, -2.85]} size={[7.1, 0.06, 0.65]} />
      {[-2.6, -1.3, 1.3, 2.6].map((x) => (
        <Ball key={x} color="#E2B43C" finish="gloss" position={[x, 0.75, -2.54]} scale={[0.06, 0.015, 0.015]} />
      ))}
      {/* four */}
      <group position={[0, 0.45, -2.53]}>
        <Box color="#2E3A33" at={[0, 0, 0]} size={[0.8, 0.7, 0.04]} />
        <Box color="#F29A3E" finish="glow" at={[0, -0.05, 0.02]} size={[0.6, 0.35, 0.02]} />
      </group>
      {/* frigo */}
      <group position={[3.2, 0, -2.6]}>
        <Box color="#F3F1EC" finish="gloss" at={[0, 1, 0]} size={[0.9, 2, 0.8]} />
        <Box color="#D8D2C6" at={[-0.3, 1.3, 0.41]} size={[0.04, 0.4, 0.02]} />
        <Ball color="#F27A9A" finish="matte" position={[0.1, 1.5, 0.41]} scale={[0.06, 0.06, 0.01]} />
        <Ball color="#F6CF4E" finish="matte" position={[0.2, 1.3, 0.41]} scale={[0.05, 0.05, 0.01]} />
      </group>
      {/* casseroles suspendues */}
      {[-1.8, -1.3, -0.8].map((x, i) => (
        <group key={x} position={[x, 1.9, -3.05]}>
          <Cylinder color="#3A3A3A" finish="matte" position={[0, 0.2, 0]} scale={[0.006, 0.3, 0.006]} />
          <Cylinder
            color={['#C96F4A', '#B8893C', '#8E8A86'][i]}
            finish="gloss"
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.14, 0.05, 0.14]}
          />
        </group>
      ))}
      {/* coupe de fruits */}
      <group position={[-2.2, 0.95, -2.8]}>
        <Ball color="#FFFFFF" finish="gloss" scale={[0.2, 0.08, 0.2]} />
        {['#E2453C', '#F6CF4E', '#8FCB7F'].map((c, i) => (
          <Ball key={c} color={c} finish="gloss" position={[(i - 1) * 0.1, 0.08, 0]} scale={0.07} />
        ))}
      </group>
    </>
  );
}

/** Rideau de pluie : traits fins qui tombent vite. */
function Raindrops() {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    group.current?.children.forEach((child, i) => {
      child.position.y = 3.2 - ((t * (2.4 + rand(i, 52)) + rand(i, 53) * 3.2) % 3.2);
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: 60 }, (_, i) => (
        <Capsule
          key={i}
          color="#D8E8F5"
          finish="gloss"
          opacity={0.6}
          position={[(rand(i, 54) - 0.5) * 7, 0, -0.6 - rand(i, 55) * 3.5]}
          scale={[0.006, 0.07, 0.006]}
        />
      ))}
    </group>
  );
}

/** Jour de pluie : ciel gris, flaques, pluie qui tombe et maisons aux fenêtres allumées. */
function Rain({ patch }: { patch: string }) {
  return (
    <>
      <Patch color={patch} />
      {[
        [1.6, -0.6, 0.35],
        [-1.7, 0.4, 0.28],
        [0.6, -1.9, 0.45],
      ].map(([x, z, r], i) => (
        <mesh
          key={i}
          geometry={GEO.disc}
          material={mat('#9FB4C6', 1, 'gloss')}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[x, 0.004, z]}
          scale={[r, r * 0.7, 1]}
        />
      ))}
      {[-4, -2.3, 2.4, 4.2].map((x, i) => (
        <group key={x} position={[x, 0, -4 - (i % 2) * 0.8]}>
          <Box color={['#E8D7C3', '#D9C7B0', '#E3D3C1', '#CFC0AA'][i]} at={[0, 0.6, 0]} size={[1.2, 1.2, 1]} />
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              geometry={GEO.box}
              material={mat('#6B4E58')}
              position={[s * 0.33, 1.38, 0]}
              rotation={[0, 0, s * -0.7]}
              scale={[0.9, 0.06, 1.05]}
            />
          ))}
          <Box color="#FFE3A0" finish="glow" at={[0.25, 0.7, 0.51]} size={[0.25, 0.25, 0.02]} />
        </group>
      ))}
      {/* parapluie jaune oublié */}
      <group position={[-1.9, 0, -1]} rotation={[0.5, 0.3, 0.9]}>
        <Cone color="#F6CF4E" finish="gloss" position={[0, 0.25, 0]} scale={[0.4, 0.2, 0.4]} />
        <Cylinder color="#6B4A2B" finish="matte" position={[0, 0.05, 0]} scale={[0.01, 0.45, 0.01]} />
      </group>
      {[-2, 0.5, 2.6].map((x) => (
        <SimpleCloud key={x} at={[x, 3.5 + rand(x, 56), -8]} size={1.4} color="#A9B6C4" />
      ))}
      <Raindrops />
    </>
  );
}

/** Fumée qui monte du volcan. */
function Smoke() {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    group.current?.children.forEach((child, i) => {
      const u = (t * 0.12 + i / 6) % 1;
      child.position.set(Math.sin(u * 3 + i) * 0.4, 4.2 + u * 2.5, 0);
      child.scale.setScalar(0.3 + u * 0.9);
    });
  });
  return (
    <group ref={group} position={[-2, 0, -11]}>
      {Array.from({ length: 6 }, (_, i) => (
        <Ball key={i} color="#6A5A5E" finish="matte" opacity={0.7} />
      ))}
    </group>
  );
}

/** Volcan : grand volcan fumant à la lave lumineuse, fougères, rochers et un œuf de dinosaure. */
function Volcano({ patch }: { patch: string }) {
  return (
    <>
      <Patch color={patch} />
      <group position={[-2, 0, -11]}>
        <Cone color="#4A3A36" finish="matte" position={[0, 2.1, 0]} scale={[3.4, 4.2, 3.4]} />
        <Cylinder color="#FF7A2E" finish="glow" position={[0, 4.15, 0]} scale={[0.75, 0.15, 0.75]} />
        {[-0.4, 0.3].map((x, i) => (
          <Capsule
            key={x}
            color="#FF8A3A"
            finish="glow"
            position={[x, 3.4 - i * 0.3, 1.2]}
            scale={[0.1, 0.8, 0.05]}
            rotation={[0.6, 0, x * 0.5]}
          />
        ))}
      </group>
      <Smoke />
      {Array.from({ length: 10 }, (_, i) => (
        <group key={i} position={[-4 + i * 0.9 + rand(i, 57) * 0.3, 0, -2.6 - rand(i, 58) * 1.2]}>
          {[0, 1, 2, 3].map((k) => (
            <Capsule
              key={k}
              color={k % 2 ? '#4E7F3C' : '#5E8F4A'}
              finish="matte"
              position={[Math.cos(k * 1.6) * 0.15, 0.25, Math.sin(k * 1.6) * 0.15]}
              scale={[0.06, 0.3, 0.02]}
              rotation={[Math.sin(k * 1.6) * 0.7, 0, -Math.cos(k * 1.6) * 0.7]}
            />
          ))}
        </group>
      ))}
      {[
        [1.9, -0.8, 0.3],
        [-1.8, 0.3, 0.22],
        [2.4, -2, 0.45],
      ].map(([x, z, r], i) => (
        <Ball key={i} color="#6E625A" finish="matte" position={[x, r * 0.5, z]} scale={[r, r * 0.7, r * 0.9]} />
      ))}
      {/* œuf tacheté dans un petit nid */}
      <group position={[1.6, 0, 0.2]}>
        <Ring
          color="#8A6343"
          finish="matte"
          position={[0, 0.03, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.14, 0.14, 0.8]}
        />
        <Ball color="#F3EAD7" finish="gloss" position={[0, 0.12, 0]} scale={[0.09, 0.12, 0.09]} />
        <Ball color="#8FCB7F" finish="matte" position={[0.04, 0.15, 0.07]} scale={[0.025, 0.025, 0.01]} />
      </group>
      <Drift colors={['#FF8A3A', '#FFB36B']} count={14} up size={0.02} />
    </>
  );
}

// ───────────────────────────── Paniers ─────────────────────────────

export const EXTRA_BEDS = ['hamac', 'voiture', 'lune', 'baignoire'];

export function ExtraBed({ id }: { id: string }) {
  switch (id) {
    case 'hamac':
      return (
        <>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.62, 0, 0]}>
              <Cylinder color="#8A6343" finish="matte" position={[0, 0.25, 0]} scale={[0.03, 0.5, 0.03]} />
              <Cylinder
                color="#E8D7B0"
                finish="matte"
                position={[-s * 0.08, 0.35, 0]}
                scale={[0.008, 0.25, 0.008]}
                rotation={[0, 0, s * 1.0]}
              />
            </group>
          ))}
          <Ball color="#E2574C" finish="matte" position={[0, 0.07, 0]} scale={[0.5, 0.06, 0.35]} />
          {[-0.3, -0.1, 0.1, 0.3].map((x) => (
            <Ball key={x} color="#FFFFFF" finish="matte" position={[x, 0.08, 0]} scale={[0.04, 0.058, 0.34]} />
          ))}
        </>
      );
    case 'voiture':
      return (
        <>
          <Box color="#E2453C" finish="gloss" at={[0, 0.08, 0]} size={[0.75, 0.14, 0.95]} />
          <Box color="#E2453C" finish="gloss" at={[0, 0.2, -0.4]} size={[0.75, 0.2, 0.12]} />
          <Box color="#E2453C" finish="gloss" at={[0, 0.16, 0.42]} size={[0.6, 0.1, 0.1]} />
          <Box color="#FFF4E3" at={[0, 0.13, 0]} size={[0.6, 0.04, 0.7]} />
          {[-1, 1].map((sx) =>
            [-1, 1].map((sz) => (
              <Cylinder
                key={`${sx}${sz}`}
                color="#2B2B33"
                finish="matte"
                position={[sx * 0.4, 0.08, sz * 0.33]}
                rotation={[0, 0, Math.PI / 2]}
                scale={[0.09, 0.06, 0.09]}
              />
            )),
          )}
          {[-1, 1].map((s) => (
            <Ball key={s} color="#FFF4C0" finish="glow" position={[s * 0.22, 0.13, 0.48]} scale={[0.05, 0.035, 0.02]} />
          ))}
          <Box color="#FFFFFF" at={[0, 0.305, -0.4]} size={[0.15, 0.01, 0.13]} />
        </>
      );
    case 'lune':
      return (
        <>
          <Ball color="#EAF0FA" finish="matte" position={[0, 0.05, 0]} scale={[0.5, 0.06, 0.4]} />
          {/* croissant de lune derrière */}
          <group position={[0, 0.5, -0.4]} rotation={[0, 0, 0.5]}>
            {Array.from({ length: 9 }, (_, i) => {
              const a = -1.3 + (i / 8) * 2.6;
              return (
                <Ball
                  key={i}
                  color="#F6D97A"
                  finish="glow"
                  position={[Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0]}
                  scale={0.15 * Math.cos(a * 0.55)}
                />
              );
            })}
          </group>
          {[
            [0.5, 0.9, -0.3],
            [-0.45, 1.1, -0.45],
          ].map(([x, y, z], i) => (
            <Ball key={i} color="#FFF4C0" finish="glow" position={[x, y, z]} scale={0.04} />
          ))}
        </>
      );
    case 'baignoire':
      return (
        <>
          <Ring
            color="#FFFFFF"
            finish="gloss"
            position={[0, 0.16, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.55, 0.42, 1.4]}
          />
          <Ball color="#FFFFFF" finish="gloss" position={[0, 0.08, 0]} scale={[0.56, 0.1, 0.43]} />
          {Array.from({ length: 14 }, (_, i) => (
            <Ball
              key={i}
              color="#FFFFFF"
              finish="gloss"
              opacity={0.85}
              position={[(rand(i, 59) - 0.5) * 0.8, 0.18 + rand(i, 60) * 0.05, (rand(i, 61) - 0.5) * 0.6]}
              scale={0.06 + rand(i, 62) * 0.05}
            />
          ))}
          {[-1, 1].map((sx) =>
            [-1, 1].map((sz) => (
              <Ball
                key={`${sx}${sz}`}
                color="#E2B43C"
                finish="gloss"
                position={[sx * 0.42, 0.02, sz * 0.3]}
                scale={0.04}
              />
            )),
          )}
          {/* petit canard */}
          <group position={[0.35, 0.22, 0.2]}>
            <Ball color="#F6CF4E" finish="gloss" scale={[0.06, 0.05, 0.07]} />
            <Ball color="#F6CF4E" finish="gloss" position={[0, 0.06, 0.03]} scale={0.035} />
            <Cone
              color="#F29A3E"
              finish="gloss"
              position={[0, 0.055, 0.07]}
              scale={[0.015, 0.03, 0.01]}
              rotation={[Math.PI / 2, 0, 0]}
            />
          </group>
        </>
      );
    default:
      return null;
  }
}

// ─────────────────────────── Décorations ───────────────────────────

export const EXTRA_DECOR_AT: Record<string, [number, number]> = {
  piano: [-2.3, -2.4],
  cabane_oiseaux: [2.3, -2.6],
  peluche_dino: [0.6, 1.25],
  feu_camp: [0.4, -2.15],
  arbre_chat: [-1.95, -1.05],
  train: [-0.9, -2.6],
  arrosoir: [1.75, -0.95],
  machine_bulles: [-1.2, -1.75],
};

/** Petit train qui tourne sur sa voie. */
function Train() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = -clock.elapsedTime * 0.8;
  });
  return (
    <>
      <Ring color="#8A6343" finish="matte" rotation={[Math.PI / 2, 0, 0]} scale={[0.35, 0.35, 0.25]} />
      <group ref={ref}>
        {['#E2453C', '#4F8FD9', '#F6CF4E'].map((color, i) => {
          const a = i * 0.45;
          return (
            <group key={color} position={[Math.cos(a) * 0.35, 0.05, Math.sin(a) * 0.35]} rotation={[0, -a, 0]}>
              <Box color={color} finish="gloss" at={[0, 0.02, 0]} size={[0.08, 0.07, 0.14]} />
              {i === 0 ? (
                <Cylinder color="#2B2B33" finish="matte" position={[0, 0.08, 0.03]} scale={[0.015, 0.05, 0.015]} />
              ) : null}
            </group>
          );
        })}
      </group>
    </>
  );
}

/** Feu de camp qui crépite (flammes qui dansent). */
function Campfire() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    ref.current?.children.forEach((child, i) => {
      child.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.25;
    });
  });
  return (
    <>
      {[0, 1, 2].map((i) => (
        <Cylinder
          key={i}
          color="#6B4A2B"
          finish="matte"
          position={[0, 0.03, 0]}
          scale={[0.025, 0.3, 0.025]}
          rotation={[Math.PI / 2, (i / 3) * Math.PI, 0]}
        />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <Ball
          key={i}
          color="#8E8A86"
          finish="matte"
          position={[Math.cos(i) * 0.17, 0.02, Math.sin(i) * 0.17]}
          scale={[0.04, 0.03, 0.04]}
        />
      ))}
      <group ref={ref}>
        <Cone color="#FF8A3A" finish="glow" position={[0, 0.13, 0]} scale={[0.08, 0.2, 0.08]} />
        <Cone color="#FFD25E" finish="glow" position={[0.02, 0.1, 0.02]} scale={[0.045, 0.13, 0.045]} />
      </group>
    </>
  );
}

/** Machine à bulles : des bulles qui s'envolent. */
function BubbleMachine() {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    group.current?.children.forEach((child, i) => {
      const u = (t * 0.4 + i / 7) % 1;
      child.position.set(0.1 + u * 0.5, 0.15 + u * 0.8 + Math.sin(t * 3 + i) * 0.05, Math.sin(i * 2) * 0.2 * u);
    });
  });
  return (
    <>
      <Box color="#7FB2E5" finish="gloss" at={[0, 0.07, 0]} size={[0.16, 0.14, 0.14]} />
      <Cylinder
        color="#F6CF4E"
        finish="gloss"
        position={[0.1, 0.12, 0]}
        rotation={[0, 0, Math.PI / 2]}
        scale={[0.04, 0.06, 0.04]}
      />
      <group ref={group}>
        {Array.from({ length: 7 }, (_, i) => (
          <Ball key={i} color="#E6F6FF" finish="gloss" opacity={0.45} scale={0.035 + (i % 3) * 0.01} />
        ))}
      </group>
    </>
  );
}

export function ExtraDecorationModel({ id }: { id: string }) {
  switch (id) {
    case 'piano':
      return (
        <group scale={1.2}>
          <Box color="#1E1A1A" finish="gloss" at={[0, 0.3, 0]} size={[0.6, 0.6, 0.22]} />
          <Box color="#1E1A1A" finish="gloss" at={[0, 0.27, 0.15]} size={[0.6, 0.06, 0.12]} />
          {Array.from({ length: 10 }, (_, i) => (
            <Box key={i} color="#FFFFFF" at={[-0.27 + i * 0.06, 0.305, 0.17]} size={[0.055, 0.01, 0.09]} />
          ))}
          <Box color="#1E1A1A" at={[0, 0.08, 0.15]} size={[0.06, 0.16, 0.06]} />
          <Cylinder color="#F3E6C8" finish="glow" position={[0.18, 0.66, 0]} scale={[0.05, 0.1, 0.05]} />
        </group>
      );
    case 'cabane_oiseaux':
      return (
        <>
          <Cylinder color="#8A6343" finish="matte" position={[0, 0.55, 0]} scale={[0.025, 1.1, 0.025]} />
          <Box color="#7FB2E5" at={[0, 1.22, 0]} size={[0.24, 0.26, 0.22]} />
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              geometry={GEO.box}
              material={mat('#E2453C')}
              position={[s * 0.08, 1.4, 0]}
              rotation={[0, 0, s * -0.7]}
              scale={[0.22, 0.03, 0.28]}
            />
          ))}
          <Ball color="#2B2B33" finish="matte" position={[0, 1.24, 0.111]} scale={[0.05, 0.05, 0.01]} />
          <Ball color="#F6CF4E" finish="gloss" position={[0.08, 1.12, 0.14]} scale={0.04} />
        </>
      );
    case 'peluche_dino':
      return (
        <group scale={0.9}>
          <Ball color="#8FCB7F" finish="matte" position={[0, 0.09, 0]} scale={[0.09, 0.09, 0.11]} />
          <Ball color="#8FCB7F" finish="matte" position={[0, 0.17, 0.09]} scale={0.06} />
          <Ball color="#1E1A1A" finish="gloss" position={[0.025, 0.19, 0.145]} scale={0.01} />
          <Ball color="#1E1A1A" finish="gloss" position={[-0.025, 0.19, 0.145]} scale={0.01} />
          <Cone
            color="#8FCB7F"
            finish="matte"
            position={[0, 0.06, -0.14]}
            scale={[0.04, 0.12, 0.04]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
          {[-0.03, 0.03].map((z) => (
            <Cone key={z} color="#F29A3E" finish="matte" position={[0, 0.18, z]} scale={[0.02, 0.05, 0.012]} />
          ))}
        </group>
      );
    case 'feu_camp':
      return <Campfire />;
    case 'arbre_chat':
      return (
        <>
          <Box color="#D8C7A8" at={[0, 0.02, 0]} size={[0.4, 0.04, 0.4]} />
          <Cylinder color="#C9A87A" finish="matte" position={[0, 0.35, 0]} scale={[0.05, 0.7, 0.05]} />
          <Cylinder color="#B8443B" finish="matte" position={[0, 0.4, 0]} scale={[0.17, 0.04, 0.17]} />
          <Cylinder color="#B8443B" finish="matte" position={[0, 0.72, 0]} scale={[0.14, 0.04, 0.14]} />
          <Cylinder color="#FFFFFF" finish="matte" position={[0.12, 0.33, 0]} scale={[0.004, 0.12, 0.004]} />
          <Ball color="#F6CF4E" finish="matte" position={[0.12, 0.26, 0]} scale={0.022} />
        </>
      );
    case 'train':
      return <Train />;
    case 'arrosoir':
      return (
        <>
          <Cylinder color="#8FCB7F" finish="gloss" position={[0, 0.1, 0]} scale={[0.09, 0.2, 0.09]} />
          <Cylinder
            color="#8FCB7F"
            finish="gloss"
            position={[0.13, 0.14, 0]}
            scale={[0.015, 0.2, 0.015]}
            rotation={[0, 0, -0.9]}
          />
          <Cone
            color="#8FCB7F"
            finish="gloss"
            position={[0.21, 0.2, 0]}
            scale={[0.03, 0.04, 0.03]}
            rotation={[0, 0, -0.9]}
          />
          <Ring color="#6FA25D" finish="gloss" position={[-0.03, 0.22, 0]} scale={[0.06, 0.06, 0.4]} />
        </>
      );
    case 'machine_bulles':
      return <BubbleMachine />;
    default:
      return null;
  }
}
