import type { ReactNode } from 'react';

import type { Outfit } from '@/lib/progress';

import { Ball, Cone, Cylinder, EYE_DEFAULTS, Ring, type EyeStyle } from './parts';

type V3 = [number, number, number];
const GOLD = '#E2B43C';

/**
 * Accessoires de la boutique portés par le compagnon.
 * `head` se dessine dans le repère de la tête (rayon ~0.5, +z = museau, +y = haut),
 * `neck` est centré sur le cou (anneau de rayon ~0.17 dans le plan XY).
 */
export function wearFor(
  outfit: Outfit | undefined,
  head: { headScale?: V3; eyes?: EyeStyle },
): { head?: ReactNode; neck?: ReactNode; back?: ReactNode } {
  if (!outfit) return {};
  const top = (head.headScale ?? [0.5, 0.44, 0.46])[1];
  const eyes = { ...EYE_DEFAULTS, ...head.eyes };
  return {
    head: (
      <>
        {outfit.tete ? <HeadWear id={outfit.tete} top={top} /> : null}
        {outfit.yeux ? <Glasses id={outfit.yeux} {...eyes} /> : null}
      </>
    ),
    neck: outfit.cou ? <NeckWear id={outfit.cou} /> : null,
    back: outfit.cou === 'cape' ? <Cape /> : null,
  };
}

function HeadWear({ id, top }: { id: string; top: number }) {
  switch (id) {
    case 'fleur':
      return (
        <group position={[0.24, top * 0.8, 0.12]} rotation={[0.3, 0.4, -0.3]}>
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2;
            return (
              <Ball
                key={i}
                color="#F4A7C0"
                finish="matte"
                position={[Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0]}
                scale={[0.06, 0.06, 0.025]}
              />
            );
          })}
          <Ball color="#F6CF4E" finish="matte" position={[0, 0, 0.02]} scale={0.04} />
        </group>
      );
    case 'noeud':
      return (
        <group position={[0.2, top * 0.86, 0.06]} rotation={[0.2, 0.3, -0.35]}>
          <Cone color="#D9455F" finish="matte" position={[-0.09, 0, 0]} scale={[0.09, 0.14, 0.05]} rotation={[0, 0, Math.PI / 2]} />
          <Cone color="#D9455F" finish="matte" position={[0.09, 0, 0]} scale={[0.09, 0.14, 0.05]} rotation={[0, 0, -Math.PI / 2]} />
          <Ball color="#B8344C" finish="matte" scale={[0.045, 0.045, 0.04]} />
        </group>
      );
    case 'beret':
      return (
        <group position={[0, top * 0.9, -0.02]} rotation={[-0.1, 0, 0.25]}>
          <Ball color="#B03A3A" finish="matte" scale={[0.36, 0.09, 0.34]} />
          <Cylinder color="#B03A3A" finish="matte" position={[0, 0.1, 0]} scale={[0.02, 0.06, 0.02]} />
        </group>
      );
    case 'chapeau_paille':
      return (
        <group position={[0, top * 0.92, -0.02]} rotation={[-0.12, 0, 0.08]}>
          <Cylinder color="#E8C779" finish="matte" scale={[0.6, 0.02, 0.6]} />
          <Ball color="#E8C779" finish="matte" position={[0, 0.06, 0]} scale={[0.3, 0.17, 0.3]} />
          <Cylinder color="#C9584A" finish="matte" position={[0, 0.05, 0]} scale={[0.31, 0.05, 0.31]} />
        </group>
      );
    case 'bonnet_noel':
      return (
        <group position={[0, top * 0.85, -0.02]} rotation={[-0.35, 0, 0.15]}>
          <Ring color="#FFFFFF" scale={[0.3, 0.3, 0.55]} rotation={[Math.PI / 2, 0, 0]} />
          <Cone color="#D33A3A" finish="matte" position={[0, 0.22, -0.04]} scale={[0.29, 0.45, 0.29]} rotation={[-0.3, 0, 0]} />
          <Ball color="#FFFFFF" position={[0, 0.43, -0.16]} scale={0.07} />
        </group>
      );
    case 'couronne':
      return (
        <group position={[0, top * 0.95, 0]} rotation={[-0.08, 0, 0]}>
          <Cylinder color={GOLD} finish="gloss" scale={[0.2, 0.1, 0.2]} />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <group key={i}>
                <Cone color={GOLD} finish="gloss" position={[Math.cos(a) * 0.17, 0.1, Math.sin(a) * 0.17]} scale={[0.05, 0.11, 0.05]} />
                <Ball
                  color={i % 2 ? '#D9455F' : '#4FA3D9'}
                  finish="gloss"
                  position={[Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2]}
                  scale={0.025}
                />
              </group>
            );
          })}
        </group>
      );
    case 'casquette':
      return (
        <group position={[0, top * 0.88, -0.02]} rotation={[-0.1, 0, 0]}>
          <Ball color="#3F7FBF" finish="matte" scale={[0.3, 0.18, 0.3]} />
          <Ball color="#3F7FBF" finish="matte" position={[0, -0.02, 0.28]} scale={[0.24, 0.02, 0.2]} />
          <Ball color="#FFFFFF" finish="matte" position={[0, 0.17, 0]} scale={0.03} />
        </group>
      );
    case 'couronne_fleurs':
      return (
        <group position={[0, top * 0.82, 0]} rotation={[-0.15, 0, 0]}>
          <Ring color="#6E9E5E" finish="matte" rotation={[Math.PI / 2, 0, 0]} scale={[0.34, 0.32, 0.3]} />
          {Array.from({ length: 9 }, (_, i) => {
            const a = (i / 9) * Math.PI * 2;
            const petal = ['#F4A7C0', '#FFFFFF', '#F6CF4E', '#C9A7F4'][i % 4];
            return (
              <group key={i} position={[Math.cos(a) * 0.34, 0.02, Math.sin(a) * 0.32]}>
                <Ball color={petal} finish="matte" scale={[0.06, 0.04, 0.06]} />
                <Ball color="#F6CF4E" finish="matte" position={[0, 0.025, 0]} scale={0.02} />
              </group>
            );
          })}
        </group>
      );
    case 'haut_de_forme':
      return (
        <group position={[0, top * 0.9, -0.02]} rotation={[-0.08, 0, 0.1]}>
          <Cylinder color="#2B2B33" finish="matte" scale={[0.36, 0.02, 0.36]} />
          <Cylinder color="#2B2B33" finish="matte" position={[0, 0.17, 0]} scale={[0.22, 0.34, 0.22]} />
          <Cylinder color="#C9584A" finish="matte" position={[0, 0.05, 0]} scale={[0.225, 0.06, 0.225]} />
        </group>
      );
    case 'corne_licorne':
      return (
        <group position={[0, top * 0.95, 0.12]} rotation={[0.35, 0, 0]}>
          <Cone color="#F6E3B4" finish="gloss" position={[0, 0.16, 0]} scale={[0.07, 0.34, 0.07]} />
          {[0.05, 0.13, 0.21].map((y) => (
            <Ring
              key={y}
              color="#E2B43C"
              finish="gloss"
              position={[0, y, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[0.065 - y * 0.15, 0.065 - y * 0.15, 0.2]}
            />
          ))}
          {/* crinière arc-en-ciel */}
          {['#F4A7C0', '#C9A7F4', '#9FD3E6'].map((color, i) => (
            <Ball key={color} color={color} finish="matte" position={[0, -0.04, -0.12 - i * 0.08]} scale={[0.07, 0.05, 0.06]} />
          ))}
        </group>
      );
    case 'aureole':
      return (
        <group position={[0, top + 0.28, -0.04]} rotation={[0.25, 0, 0]}>
          <Ring color="#FFE08A" finish="glow" rotation={[Math.PI / 2, 0, 0]} scale={[0.25, 0.25, 0.4]} />
        </group>
      );
    default:
      return null;
  }
}

function Glasses({ id, spread, height, depth, size }: { id: string } & typeof EYE_DEFAULTS) {
  const r = size * 1.45;
  const rim =
    id === 'lunettes_coeur'
      ? '#D9455F'
      : id === 'lunettes_soleil'
        ? '#1E1A1A'
        : id === 'lunettes_etoiles'
          ? '#E2B43C'
          : '#3A2A22';
  const lens = id === 'lunettes_soleil' ? '#1E1A1A' : id === 'lunettes_coeur' ? '#F27A9A' : '#FFFFFF';
  const lensOpacity = id === 'lunettes_soleil' ? 0.85 : id === 'lunettes_coeur' ? 0.7 : 0.18;
  const z = depth + size * 0.75;
  return (
    <group position={[0, height, z]}>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * spread, 0, 0]} rotation={[0, side * 0.25, 0]}>
          {id === 'lunettes_etoiles' ? (
            // étoile : cinq branches
            <>
              {[0, 1, 2, 3, 4].map((i) => (
                <Cone
                  key={i}
                  color="#F6CF4E"
                  opacity={0.85}
                  finish="gloss"
                  position={[Math.sin((i / 5) * Math.PI * 2) * r * 0.45, Math.cos((i / 5) * Math.PI * 2) * r * 0.45, 0]}
                  rotation={[0, 0, -(i / 5) * Math.PI * 2]}
                  scale={[r * 0.38, r * 0.8, 0.01]}
                />
              ))}
              <Ball color="#F6CF4E" opacity={0.85} finish="gloss" scale={[r * 0.55, r * 0.55, 0.01]} />
            </>
          ) : id === 'lunettes_coeur' ? (
            // cœur : deux bosses + une pointe
            <>
              <Ball color={lens} opacity={lensOpacity} finish="gloss" position={[-r * 0.35, r * 0.2, 0]} scale={[r * 0.55, r * 0.55, 0.01]} />
              <Ball color={lens} opacity={lensOpacity} finish="gloss" position={[r * 0.35, r * 0.2, 0]} scale={[r * 0.55, r * 0.55, 0.01]} />
              <Cone
                color={lens}
                opacity={lensOpacity}
                finish="gloss"
                position={[0, -r * 0.35, 0]}
                scale={[r * 0.95, r * 0.8, 0.01]}
                rotation={[0, 0, Math.PI]}
              />
            </>
          ) : (
            <>
              <Ring color={rim} finish="gloss" scale={[r, r, r * 0.6]} />
              <Ball color={lens} opacity={lensOpacity} finish="gloss" scale={[r * 0.95, r * 0.95, 0.01]} />
            </>
          )}
        </group>
      ))}
      {/* pont et branches */}
      <Cylinder color={rim} finish="gloss" scale={[0.012, spread * 2 - r * 1.8, 0.012]} rotation={[0, 0, Math.PI / 2]} />
      {[-1, 1].map((side) => (
        <Cylinder
          key={side}
          color={rim}
          finish="gloss"
          position={[side * (spread + r * 0.95), 0, -0.14]}
          scale={[0.01, 0.28, 0.01]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      ))}
    </group>
  );
}

function NeckWear({ id }: { id: string }) {
  switch (id) {
    case 'foulard':
      return (
        <>
          <Ring color="#D9455F" finish="matte" scale={[0.19, 0.19, 0.45]} />
          {/* pointe du foulard sur le poitrail */}
          <Cone color="#D9455F" finish="matte" position={[0, -0.2, 0.06]} scale={[0.13, 0.16, 0.03]} rotation={[0.3, 0, Math.PI]} />
          <Ball color="#FFFFFF" finish="matte" position={[0.03, -0.2, 0.085]} scale={0.015} />
          <Ball color="#FFFFFF" finish="matte" position={[-0.04, -0.15, 0.08]} scale={0.015} />
        </>
      );
    case 'clochette':
      return (
        <>
          <Ring color="#3F7FBF" finish="matte" scale={[0.185, 0.185, 0.25]} />
          <Ball color={GOLD} finish="gloss" position={[0, -0.2, 0.04]} scale={0.045} />
          <Ball color="#5A4420" finish="matte" position={[0, -0.235, 0.05]} scale={0.012} />
        </>
      );
    case 'papillon':
      return (
        <group position={[0, -0.17, 0.08]} rotation={[0.4, 0, 0]}>
          <Cone color="#2B2B33" finish="matte" position={[-0.06, 0, 0]} scale={[0.06, 0.09, 0.035]} rotation={[0, 0, -Math.PI / 2]} />
          <Cone color="#2B2B33" finish="matte" position={[0.06, 0, 0]} scale={[0.06, 0.09, 0.035]} rotation={[0, 0, Math.PI / 2]} />
          <Ball color="#1C1C22" finish="matte" scale={0.03} />
        </group>
      );
    case 'echarpe':
      return (
        <>
          <Ring color="#7FA36F" finish="matte" scale={[0.19, 0.19, 0.9]} />
          <Ring color="#F2E8D9" finish="matte" position={[0, 0, 0.0]} scale={[0.2, 0.2, 0.3]} />
          <group position={[0.08, -0.12, 0.12]} rotation={[0.5, 0, 0.2]}>
            <Cylinder color="#7FA36F" finish="matte" position={[0, -0.08, 0]} scale={[0.045, 0.18, 0.02]} />
            <Cylinder color="#F2E8D9" finish="matte" position={[0, -0.12, 0.001]} scale={[0.046, 0.03, 0.021]} />
          </group>
        </>
      );
    case 'collier_coeur':
      return (
        <>
          <Ring color="#E2B43C" finish="gloss" scale={[0.185, 0.185, 0.12]} />
          <group position={[0, -0.21, 0.05]} rotation={[0.3, 0, 0]}>
            <Ball color="#E2557A" finish="gloss" position={[-0.018, 0.012, 0]} scale={[0.026, 0.026, 0.015]} />
            <Ball color="#E2557A" finish="gloss" position={[0.018, 0.012, 0]} scale={[0.026, 0.026, 0.015]} />
            <Cone
              color="#E2557A"
              finish="gloss"
              position={[0, -0.018, 0]}
              scale={[0.045, 0.04, 0.015]}
              rotation={[0, 0, Math.PI]}
            />
          </group>
        </>
      );
    case 'perles':
      return (
        <>
          {Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * Math.PI * 2;
            return (
              <Ball
                key={i}
                color="#FBF6EE"
                finish="gloss"
                position={[Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0]}
                scale={0.026}
              />
            );
          })}
        </>
      );
    case 'cape':
      return (
        <>
          <Ring color="#C0392B" finish="matte" scale={[0.18, 0.18, 0.25]} />
          <Ball color="#F6CF4E" finish="matte" position={[0, -0.03, 0.17]} scale={0.03} />
        </>
      );
    default:
      return null;
  }
}

/** Cape de héros posée sur le dos, avec un petit éclair doré. */
function Cape() {
  return (
    <>
      <Ball color="#C0392B" position={[0, 0.02, -0.05]} scale={[0.3, 0.05, 0.44]} rotation={[-0.06, 0, 0]} />
      {[-1, 1].map((side) => (
        <Ball
          key={side}
          color="#A93226"
          position={[side * 0.24, -0.08, -0.08]}
          rotation={[0, 0, side * 0.9]}
          scale={[0.16, 0.03, 0.4]}
        />
      ))}
      <Cone color="#F6CF4E" finish="gloss" position={[0, 0.07, -0.08]} rotation={[-Math.PI / 2, 0, 0.5]} scale={[0.06, 0.12, 0.01]} />
    </>
  );
}
