import { useFrame } from '@react-three/fiber/native';
import { useRef } from 'react';
import * as THREE from 'three';

import { Ball, Capsule, Cone, Cylinder, EYE_DEFAULTS, GEO, mat, Ring } from './parts';

// Troisième fournée d'accessoires (wardrobe.tsx s'en sert quand un article ne lui est pas connu).
// Mêmes repères que wardrobe.tsx : tête de rayon ~0.5 (+z = museau), cou = anneau de rayon ~0.17,
// dos = au-dessus du milieu du dos.

const ARCH = new THREE.TorusGeometry(1, 0.14, 10, 24, Math.PI);

/** Hélice de casquette qui tourne. */
function Propeller() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.elapsedTime * 9;
  });
  return (
    <group ref={ref} position={[0, 0.24, 0]}>
      {[0, 1, 2].map((i) => (
        <Ball
          key={i}
          color={['#E2453C', '#F6CF4E', '#4F8FD9'][i]}
          finish="gloss"
          position={[Math.cos((i / 3) * Math.PI * 2) * 0.09, 0, Math.sin((i / 3) * Math.PI * 2) * 0.09]}
          rotation={[0, -(i / 3) * Math.PI * 2, 0.25]}
          scale={[0.09, 0.01, 0.035]}
        />
      ))}
      <Ball color="#FFFFFF" finish="gloss" scale={0.025} />
    </group>
  );
}

/** Petit nuage de pluie qui flotte au-dessus de la tête (gouttes qui tombent). */
function RainCloud({ top }: { top: number }) {
  const drops = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    drops.current?.children.forEach((child, i) => {
      child.position.y = -0.08 - ((t * 0.9 + i * 0.33) % 0.35);
    });
  });
  return (
    <group position={[0, top + 0.42, -0.02]}>
      <Ball color="#C9D3DE" finish="matte" scale={[0.2, 0.1, 0.13]} />
      <Ball color="#D8E0E8" finish="matte" position={[0.13, -0.02, 0]} scale={[0.12, 0.08, 0.1]} />
      <Ball color="#D8E0E8" finish="matte" position={[-0.13, -0.02, 0]} scale={[0.12, 0.08, 0.1]} />
      <group ref={drops}>
        {[-0.1, 0, 0.1].map((x) => (
          <Ball key={x} color="#7FB2E5" finish="gloss" position={[x, -0.1, 0]} scale={[0.012, 0.022, 0.012]} />
        ))}
      </group>
    </group>
  );
}

export function ExtraHeadWear({ id, top }: { id: string; top: number }) {
  switch (id) {
    case 'melon':
      return (
        <group position={[0, top * 0.92, -0.02]} rotation={[-0.08, 0, 0.12]}>
          <Ball color="#2B2B33" finish="matte" scale={[0.36, 0.03, 0.34]} />
          <Ball color="#2B2B33" finish="matte" position={[0, 0.06, 0]} scale={[0.23, 0.2, 0.22]} />
          <Cylinder color="#8C3A3A" finish="matte" position={[0, 0.03, 0]} scale={[0.232, 0.04, 0.222]} />
        </group>
      );
    case 'bandeau_sport':
      return (
        <group position={[0, top * 0.62, 0]} rotation={[-0.15, 0, 0]}>
          <Ring color="#F3F1EC" finish="matte" rotation={[Math.PI / 2, 0, 0]} scale={[0.47, 0.44, 0.9]} />
          <Ring
            color="#E2453C"
            finish="matte"
            position={[0, 0.03, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.475, 0.445, 0.25]}
          />
        </group>
      );
    case 'oreilles_lapin':
      return (
        <group position={[0, 0.04, -0.02]} rotation={[-0.25, 0, 0]}>
          <mesh geometry={ARCH} material={mat('#F3F1EC', 1, 'gloss')} scale={[0.5, top + 0.04, 0.12]} />
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.16, top + 0.04, 0]} rotation={[0, 0, s * -0.25]}>
              <Capsule color="#FFFFFF" finish="matte" position={[0, 0.2, 0]} scale={[0.06, 0.18, 0.025]} />
              <Capsule color="#F4A7C0" finish="matte" position={[0, 0.2, 0.015]} scale={[0.035, 0.14, 0.015]} />
            </group>
          ))}
        </group>
      );
    case 'cornes_diable':
      return (
        <group position={[0, top * 0.92, 0.08]}>
          {[-1, 1].map((s) => (
            <Cone
              key={s}
              color="#D9302E"
              finish="gloss"
              position={[s * 0.16, 0.08, 0]}
              scale={[0.07, 0.22, 0.07]}
              rotation={[0, 0, s * -0.45]}
            />
          ))}
        </group>
      );
    case 'antennes':
      return (
        <group position={[0, top * 0.8, 0.02]}>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.1, 0, 0]} rotation={[0.2, 0, s * -0.35]}>
              <Cylinder color="#2B2B33" finish="matte" position={[0, 0.13, 0]} scale={[0.008, 0.26, 0.008]} />
              <Ball color="#8FE38A" finish="glow" position={[0, 0.27, 0]} scale={0.035} />
            </group>
          ))}
        </group>
      );
    case 'laurier':
      return (
        <group position={[0, top * 0.72, 0]} rotation={[-0.2, 0, 0]}>
          {Array.from({ length: 14 }, (_, i) => {
            // deux branches qui se rejoignent devant, ouvertes derrière
            const a = Math.PI / 2 + (i < 7 ? 1 : -1) * (0.35 + (i % 7) * 0.33);
            return (
              <Ball
                key={i}
                color={i % 2 ? '#C9A040' : '#E2B43C'}
                finish="gloss"
                position={[Math.cos(a) * 0.44, 0.02, Math.sin(a) * 0.42]}
                rotation={[0, -a, 0.6]}
                scale={[0.06, 0.022, 0.03]}
              />
            );
          })}
        </group>
      );
    case 'casquette_helice':
      return (
        <group position={[0, top * 0.88, -0.02]} rotation={[-0.1, 0, 0]}>
          {[0, 1, 2, 3].map((i) => (
            <Ball
              key={i}
              color={['#E2453C', '#F6CF4E', '#4F8FD9', '#8FCB7F'][i]}
              finish="matte"
              rotation={[0, (i / 4) * Math.PI * 2, 0]}
              position={[
                Math.sin((i / 4) * Math.PI * 2 + Math.PI / 4) * 0.08,
                0,
                Math.cos((i / 4) * Math.PI * 2 + Math.PI / 4) * 0.08,
              ]}
              scale={[0.22, 0.17, 0.22]}
            />
          ))}
          <Ball color="#4F8FD9" finish="matte" position={[0, -0.02, 0.28]} scale={[0.22, 0.02, 0.18]} />
          <Cylinder color="#B0B0B8" finish="gloss" position={[0, 0.2, 0]} scale={[0.01, 0.06, 0.01]} />
          <Propeller />
        </group>
      );
    case 'nuage_pluie':
      return <RainCloud top={top} />;
    default:
      return null;
  }
}

export function ExtraGlasses({ id, spread, height, depth, size }: { id: string } & typeof EYE_DEFAULTS) {
  const r = size * 1.45;
  const z = depth + size * 0.75;
  switch (id) {
    case 'lunettes_nerd':
      // grosses montures noires carrées
      return (
        <group position={[0, height, z]}>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * spread, 0, 0]} rotation={[0, s * 0.25, 0]}>
              {[
                [0, r, r * 2.2, r * 0.3],
                [0, -r, r * 2.2, r * 0.3],
                [r, 0, r * 0.3, r * 2.2],
                [-r, 0, r * 0.3, r * 2.2],
              ].map(([x, y, w, h], i) => (
                <mesh
                  key={i}
                  geometry={GEO.box}
                  material={mat('#1E1A1A', 1, 'gloss')}
                  position={[x, y, 0]}
                  scale={[w, h, r * 0.3]}
                />
              ))}
              <Ball color="#FFFFFF" opacity={0.18} finish="gloss" scale={[r * 0.95, r * 0.95, 0.01]} />
            </group>
          ))}
          <Cylinder
            color="#1E1A1A"
            finish="gloss"
            scale={[0.018, spread * 2 - r * 2, 0.018]}
            rotation={[0, 0, Math.PI / 2]}
          />
          <Ball color="#FFFFFF" finish="matte" position={[0, 0, 0.01]} scale={[0.025, 0.02, 0.02]} />
        </group>
      );
    case 'lunettes_plongee':
      return (
        <group position={[0, height, 0]}>
          <Ring
            color="#2B2B33"
            finish="matte"
            position={[0, 0, -0.02]}
            rotation={[Math.PI / 2 - 0.1, 0, 0]}
            scale={[0.52, 0.5, 0.25]}
          />
          <group position={[0, 0, z - size * 0.2]}>
            <Ball color="#4FC3D9" finish="gloss" scale={[spread + r * 1.25, r * 1.2, size * 0.5]} />
            <Ball
              color="#DFF6FF"
              opacity={0.5}
              finish="gloss"
              position={[0, 0, size * 0.2]}
              scale={[spread + r * 1.05, r * 1.0, size * 0.42]}
            />
          </group>
          {/* tuba */}
          <group position={[0.42, 0.05, 0.1]}>
            <Cylinder color="#F6CF4E" finish="gloss" position={[0, 0.15, 0]} scale={[0.03, 0.4, 0.03]} />
            <Cylinder color="#E2453C" finish="gloss" position={[0, 0.36, 0]} scale={[0.034, 0.03, 0.034]} />
          </group>
        </group>
      );
    case 'lunettes_disco':
      return (
        <group position={[0, height, z]}>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * spread, 0, 0]} rotation={[0, s * 0.25, 0]}>
              <Ring color="#C9A7F4" finish="gloss" scale={[r, r, r * 0.6]} />
              {Array.from({ length: 8 }, (_, i) => (
                <Ball
                  key={i}
                  color={['#FFFFFF', '#F6CF4E', '#9FD3E6', '#F4A7C0'][i % 4]}
                  finish="glow"
                  position={[Math.cos((i / 8) * Math.PI * 2) * r, Math.sin((i / 8) * Math.PI * 2) * r, r * 0.2]}
                  scale={r * 0.16}
                />
              ))}
              <Ball color="#7A5CC9" opacity={0.6} finish="gloss" scale={[r * 0.95, r * 0.95, 0.01]} />
            </group>
          ))}
          <Cylinder
            color="#C9A7F4"
            finish="gloss"
            scale={[0.012, spread * 2 - r * 1.8, 0.012]}
            rotation={[0, 0, Math.PI / 2]}
          />
        </group>
      );
    case 'lunettes_nez':
      // lunettes rigolotes avec gros nez et moustache
      return (
        <group position={[0, height, z]}>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * spread, 0, 0]} rotation={[0, s * 0.25, 0]}>
              <Ring color="#1E1A1A" finish="gloss" scale={[r, r, r * 0.6]} />
              <Ball color="#FFFFFF" opacity={0.18} finish="gloss" scale={[r * 0.95, r * 0.95, 0.01]} />
              <Capsule
                color="#2B2018"
                finish="matte"
                position={[0, r * 1.25, 0]}
                scale={[r * 0.25, r * 0.7, r * 0.2]}
                rotation={[0, 0, Math.PI / 2 + s * 0.2]}
              />
            </group>
          ))}
          <Ball color="#F2B8A0" finish="matte" position={[0, -r * 1.1, 0.06]} scale={[r * 0.75, r * 0.85, r * 0.9]} />
          {[-1, 1].map((s) => (
            <Capsule
              key={s}
              color="#2B2018"
              finish="matte"
              position={[s * r * 0.8, -r * 2.1, 0.06]}
              scale={[r * 0.3, r * 0.85, r * 0.25]}
              rotation={[0, 0, s * 1.2]}
            />
          ))}
        </group>
      );
    default:
      return null;
  }
}

export function ExtraNeck({ id }: { id: string }) {
  switch (id) {
    case 'collier_clous':
      return (
        <>
          <Ring color="#2B2B33" finish="gloss" scale={[0.19, 0.19, 0.5]} />
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 2;
            return (
              <Cone
                key={i}
                color="#D8DDE6"
                finish="gloss"
                position={[Math.cos(a) * 0.215, Math.sin(a) * 0.215, 0]}
                rotation={[0, 0, a - Math.PI / 2]}
                scale={[0.018, 0.04, 0.018]}
              />
            );
          })}
        </>
      );
    case 'grelots':
      return (
        <>
          <Ring color="#C0392B" finish="matte" scale={[0.19, 0.19, 0.4]} />
          {[-0.6, -0.2, 0.2, 0.6].map((a) => (
            <Ball
              key={a}
              color="#E2B43C"
              finish="gloss"
              position={[Math.sin(a) * 0.2, -Math.cos(a) * 0.2 - 0.03, 0.04]}
              scale={0.035}
            />
          ))}
          <Cone
            color="#3E8E4A"
            finish="matte"
            position={[0.08, -0.13, 0.12]}
            scale={[0.05, 0.06, 0.01]}
            rotation={[0.3, 0, 0.6]}
          />
        </>
      );
    case 'bouee':
    case 'carapace':
    case 'jetpack':
      return null;
    case 'guitare':
      // bandoulière en travers du poitrail
      return <Ring color="#6B4429" finish="matte" scale={[0.19, 0.19, 0.25]} rotation={[0, 0, 0.6]} />;
    default:
      return null;
  }
}

/** Flamme du jetpack qui vacille. */
function Flames() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    ref.current?.children.forEach((child, i) => {
      child.scale.y = 0.08 + Math.abs(Math.sin(t * 18 + i * 2)) * 0.05;
    });
  });
  return (
    <group ref={ref}>
      {[-1, 1].map((s) => (
        <Cone
          key={s}
          color="#FF8A3A"
          finish="glow"
          position={[s * 0.07, -0.21, -0.06]}
          rotation={[Math.PI, 0, 0]}
          scale={[0.03, 0.1, 0.03]}
        />
      ))}
    </group>
  );
}

export function ExtraBack({ id }: { id: string }) {
  switch (id) {
    case 'bouee':
      // bouée autour du ventre, avec son canard
      return (
        <group position={[0, -0.22, 0.02]}>
          <Ring color="#F27A9A" finish="gloss" scale={[0.31, 0.3, 1.0]} />
          {[0, 1, 2, 3].map((i) => (
            <Ball
              key={i}
              color="#FFFFFF"
              finish="gloss"
              position={[Math.cos((i / 4) * Math.PI * 2 + 0.4) * 0.34, Math.sin((i / 4) * Math.PI * 2 + 0.4) * 0.33, 0]}
              scale={[0.05, 0.05, 0.05]}
            />
          ))}
          <group position={[0, 0.33, 0.04]}>
            <Ball color="#F6CF4E" finish="gloss" scale={[0.05, 0.04, 0.06]} />
            <Ball color="#F6CF4E" finish="gloss" position={[0, 0.05, 0.03]} scale={0.03} />
            <Cone
              color="#F29A3E"
              finish="gloss"
              position={[0, 0.045, 0.065]}
              scale={[0.012, 0.025, 0.01]}
              rotation={[Math.PI / 2, 0, 0]}
            />
          </group>
        </group>
      );
    case 'carapace':
      return (
        <group position={[0, -0.02, -0.03]}>
          <Ball color="#5E8A5A" finish="gloss" scale={[0.27, 0.12, 0.4]} />
          {[
            [0, 0.1, 0],
            [0.12, 0.07, 0.15],
            [-0.12, 0.07, 0.15],
            [0.12, 0.07, -0.15],
            [-0.12, 0.07, -0.15],
            [0, 0.08, 0.26],
            [0, 0.08, -0.26],
          ].map(([x, y, z], i) => (
            <Ball key={i} color="#7DA86E" finish="gloss" position={[x, y, z]} scale={[0.08, 0.04, 0.08]} />
          ))}
          <Ring
            color="#E6D3A0"
            finish="matte"
            position={[0, -0.02, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.27, 0.4, 0.3]}
          />
        </group>
      );
    case 'jetpack':
      return (
        <group position={[0, 0.04, 0.05]} rotation={[-0.3, 0, 0]}>
          {[-1, 1].map((s) => (
            <group key={s}>
              <Capsule color="#D8DDE6" finish="gloss" position={[s * 0.07, 0, 0]} scale={[0.06, 0.12, 0.06]} />
              <Cone color="#E2453C" finish="gloss" position={[s * 0.07, 0.17, 0]} scale={[0.06, 0.07, 0.06]} />
              <Cylinder color="#2B2B33" finish="matte" position={[s * 0.07, -0.17, 0]} scale={[0.04, 0.04, 0.04]} />
            </group>
          ))}
          <group rotation={[0.3, 0, 0]}>
            <Flames />
          </group>
        </group>
      );
    case 'guitare':
      return (
        <group position={[0.06, 0.1, 0]} rotation={[0, 0, -0.35]} scale={1.35}>
          <Ball color="#C9813F" finish="gloss" position={[0, 0, -0.12]} scale={[0.12, 0.035, 0.12]} />
          <Ball color="#C9813F" finish="gloss" position={[0, 0, 0.0]} scale={[0.09, 0.035, 0.09]} />
          <Ball color="#3A2418" finish="matte" position={[0, 0.03, -0.06]} scale={[0.03, 0.01, 0.03]} />
          <GuitarNeck />
        </group>
      );
    default:
      return null;
  }
}

/** Manche de la guitare. */
function GuitarNeck() {
  return <mesh geometry={GEO.box} material={mat('#5A3A24')} position={[0, 0.01, 0.2]} scale={[0.035, 0.02, 0.28]} />;
}
