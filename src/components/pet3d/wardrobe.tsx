import type { ReactNode } from 'react';
import * as THREE from 'three';

import type { Outfit } from '@/lib/progress';

import { Ball, Capsule, Cone, Cylinder, EYE_DEFAULTS, mat, Ring, type EyeStyle } from './parts';
import { ExtraBack, ExtraGlasses, ExtraHeadWear, ExtraNeck } from './wardrobe-extras';

type V3 = [number, number, number];
const GOLD = '#E2B43C';
/** Arceau (demi-anneau) qui passe par-dessus la tête : serre-tête, casque audio. */
const ARCH = new THREE.TorusGeometry(1, 0.14, 10, 24, Math.PI);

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
    back: outfit.cou ? <BackWear id={outfit.cou} /> : null,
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
          <Cone
            color="#D9455F"
            finish="matte"
            position={[-0.09, 0, 0]}
            scale={[0.09, 0.14, 0.05]}
            rotation={[0, 0, Math.PI / 2]}
          />
          <Cone
            color="#D9455F"
            finish="matte"
            position={[0.09, 0, 0]}
            scale={[0.09, 0.14, 0.05]}
            rotation={[0, 0, -Math.PI / 2]}
          />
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
          <Cone
            color="#D33A3A"
            finish="matte"
            position={[0, 0.22, -0.04]}
            scale={[0.29, 0.45, 0.29]}
            rotation={[-0.3, 0, 0]}
          />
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
                <Cone
                  color={GOLD}
                  finish="gloss"
                  position={[Math.cos(a) * 0.17, 0.1, Math.sin(a) * 0.17]}
                  scale={[0.05, 0.11, 0.05]}
                />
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
            <Ball
              key={color}
              color={color}
              finish="matte"
              position={[0, -0.04, -0.12 - i * 0.08]}
              scale={[0.07, 0.05, 0.06]}
            />
          ))}
        </group>
      );
    case 'sorciere':
      return (
        <group position={[0, top * 0.9, -0.03]} rotation={[-0.15, 0, 0.12]}>
          <Cylinder color="#4B2E6B" finish="matte" scale={[0.56, 0.02, 0.56]} />
          <Cone
            color="#4B2E6B"
            finish="matte"
            position={[0, 0.3, -0.04]}
            scale={[0.26, 0.6, 0.26]}
            rotation={[-0.25, 0, 0.1]}
          />
          <Cylinder color="#E2B43C" finish="gloss" position={[0, 0.05, 0]} scale={[0.262, 0.05, 0.262]} />
          <Ball color="#F6CF4E" finish="glow" position={[0.05, 0.16, 0.21]} scale={[0.04, 0.04, 0.01]} />
        </group>
      );
    case 'viking':
      return (
        <group position={[0, top * 0.72, -0.02]}>
          <Ball color="#9AA3AD" finish="gloss" scale={[0.36, 0.24, 0.36]} />
          <Cylinder color="#B8893C" finish="gloss" position={[0, -0.02, 0]} scale={[0.365, 0.05, 0.365]} />
          <Cylinder
            color="#B8893C"
            finish="gloss"
            position={[0, 0.1, 0]}
            scale={[0.03, 0.22, 0.37]}
            rotation={[0, Math.PI / 2, 0]}
          />
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.32, 0.08, 0]} rotation={[0, 0, s * -0.9]}>
              <Cone
                color="#F3EAD7"
                finish="gloss"
                position={[0, 0.12, 0]}
                scale={[0.06, 0.24, 0.06]}
                rotation={[0, 0, s * 0.35]}
              />
            </group>
          ))}
        </group>
      );
    case 'cowboy':
      return (
        <group position={[0, top * 0.9, -0.02]} rotation={[-0.1, 0, -0.08]}>
          <Ball color="#9A6A3E" finish="matte" scale={[0.6, 0.035, 0.5]} />
          {[-1, 1].map((s) => (
            <Ball
              key={s}
              color="#9A6A3E"
              finish="matte"
              position={[s * 0.5, 0.06, 0]}
              scale={[0.14, 0.06, 0.4]}
              rotation={[0, 0, s * 0.5]}
            />
          ))}
          <Ball color="#9A6A3E" finish="matte" position={[0, 0.13, 0]} scale={[0.27, 0.2, 0.25]} />
          <Cylinder color="#4A2E1C" finish="matte" position={[0, 0.06, 0]} scale={[0.272, 0.05, 0.252]} />
        </group>
      );
    case 'toque':
      return (
        <group position={[0, top * 0.92, -0.02]} rotation={[-0.08, 0, 0.06]}>
          <Cylinder color="#FFFFFF" finish="matte" position={[0, 0.1, 0]} scale={[0.24, 0.22, 0.24]} />
          {[-1, 0, 1].map((i) => (
            <Ball key={i} color="#FFFFFF" finish="matte" position={[i * 0.13, 0.27, 0]} scale={[0.16, 0.13, 0.2]} />
          ))}
          <Ball color="#FFFFFF" finish="matte" position={[0, 0.3, 0.06]} scale={[0.16, 0.13, 0.14]} />
        </group>
      );
    case 'chapeau_fete':
      return (
        <group position={[0.1, top * 0.95, 0]} rotation={[-0.1, 0, -0.3]}>
          <Cone color="#4FA3D9" finish="gloss" position={[0, 0.17, 0]} scale={[0.14, 0.36, 0.14]} />
          {[0.06, 0.16, 0.26].map((y, i) => (
            <Ball
              key={y}
              color={['#F6CF4E', '#F27A9A', '#FFFFFF'][i]}
              finish="matte"
              position={[0, y, 0.135 - y * 0.42]}
              scale={[0.025, 0.025, 0.01]}
            />
          ))}
          <Ball color="#F27A9A" finish="matte" position={[0, 0.37, 0]} scale={0.045} />
        </group>
      );
    case 'bob':
      return (
        <group position={[0, top * 0.86, -0.02]} rotation={[-0.08, 0, 0]}>
          <Ball color="#F2C14E" finish="matte" position={[0, 0.06, 0]} scale={[0.32, 0.18, 0.32]} />
          <Cone color="#F2C14E" finish="matte" position={[0, 0.0, 0]} scale={[0.46, 0.1, 0.46]} />
          <Cylinder color="#E07A3F" finish="matte" position={[0, 0.05, 0]} scale={[0.325, 0.04, 0.325]} />
        </group>
      );
    case 'pirate':
      return (
        <group position={[0, top * 0.88, -0.02]} rotation={[-0.1, 0, 0]}>
          <Ball color="#1E1A1A" finish="matte" position={[0, 0.08, 0]} scale={[0.28, 0.17, 0.27]} />
          <Ball color="#1E1A1A" finish="matte" scale={[0.5, 0.06, 0.36]} />
          {[-1, 1].map((s) => (
            <Ball
              key={s}
              color="#1E1A1A"
              finish="matte"
              position={[s * 0.38, 0.07, -0.05]}
              scale={[0.16, 0.08, 0.26]}
              rotation={[0, 0, s * 0.7]}
            />
          ))}
          <Ball color="#E2B43C" finish="gloss" position={[0, 0.02, 0.36]} scale={[0.34, 0.012, 0.012]} />
          <Ball color="#FFFFFF" finish="matte" position={[0, 0.12, 0.25]} scale={[0.055, 0.05, 0.02]} />
          {[-1, 1].map((s) => (
            <Cylinder
              key={s}
              color="#FFFFFF"
              finish="matte"
              position={[0, 0.06, 0.25]}
              scale={[0.012, 0.13, 0.01]}
              rotation={[0, 0, s * 0.9]}
            />
          ))}
        </group>
      );
    case 'bonnet_laine':
      return (
        <group position={[0, top * 0.8, -0.03]} rotation={[-0.2, 0, 0]}>
          <Ball color="#D9455F" finish="matte" position={[0, 0.06, 0]} scale={[0.36, 0.28, 0.36]} />
          <Ring
            color="#F2E8D9"
            finish="matte"
            position={[0, -0.04, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.36, 0.36, 0.7]}
          />
          <Ball color="#F2E8D9" finish="matte" position={[0, 0.36, 0]} scale={0.09} />
        </group>
      );
    case 'diademe':
      return (
        <group position={[0, 0.02, 0.04]} rotation={[-0.35, 0, 0]}>
          <mesh geometry={ARCH} material={mat('#D8DDE6', 1, 'gloss')} scale={[0.5, top + 0.03, 0.12]} />
          {[-1, 0, 1].map((i) => (
            <group key={i} position={[i * 0.12, top + 0.03 - Math.abs(i) * 0.03, 0]}>
              <Cone color="#D8DDE6" finish="gloss" position={[0, 0.05, 0]} scale={[0.03, i ? 0.07 : 0.11, 0.02]} />
              <Ball
                color={i ? '#9FD3E6' : '#F27A9A'}
                finish="gloss"
                position={[0, 0.03, 0.02]}
                scale={i ? 0.018 : 0.026}
              />
            </group>
          ))}
        </group>
      );
    case 'sombrero':
      return (
        <group position={[0, top * 0.9, -0.02]} rotation={[0.12, 0, 0.08]}>
          <Ball color="#E8B65A" finish="matte" scale={[0.74, 0.06, 0.74]} />
          <Ring
            color="#D9455F"
            finish="matte"
            position={[0, 0.03, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.62, 0.62, 0.2]}
          />
          <Cone color="#E8B65A" finish="matte" position={[0, 0.2, 0]} scale={[0.27, 0.4, 0.27]} />
          <Cylinder color="#4FA36A" finish="matte" position={[0, 0.06, 0]} scale={[0.24, 0.05, 0.24]} />
          <Cylinder color="#D9455F" finish="matte" position={[0, 0.11, 0]} scale={[0.2, 0.04, 0.2]} />
        </group>
      );
    case 'casque_astronaute':
      return (
        <group position={[0, -0.02, 0.02]}>
          <Ball color="#CFE8FF" opacity={0.22} finish="gloss" scale={[0.66, 0.6, 0.62]} />
          <Ring
            color="#F3F1F7"
            finish="gloss"
            position={[0, -0.42, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.45, 0.42, 0.9]}
          />
          <Cylinder color="#F3F1F7" finish="gloss" position={[0.3, 0.55, -0.1]} scale={[0.012, 0.16, 0.012]} />
          <Ball color="#D9455F" finish="glow" position={[0.3, 0.64, -0.1]} scale={0.03} />
        </group>
      );
    case 'ecouteurs':
      return (
        <group position={[0, 0.02, -0.04]}>
          <mesh geometry={ARCH} material={mat('#2B2B33', 1, 'gloss')} scale={[0.52, top + 0.08, 0.15]} />
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <Cylinder color="#F27A9A" finish="gloss" scale={[0.14, 0.08, 0.14]} />
              <Cylinder color="#2B2B33" finish="matte" position={[0, s * 0.04, 0]} scale={[0.1, 0.02, 0.1]} />
            </group>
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
      return <ExtraHeadWear id={id} top={top} />;
  }
}

function Glasses(props: { id: string } & typeof EYE_DEFAULTS) {
  const special = specialGlasses(props);
  if (special) return special;
  const { id, spread, height, depth, size } = props;
  const r = size * 1.45;
  const rim = GLASSES_RIM[id] ?? '#3A2A22';
  const lens = id === 'lunettes_soleil' ? '#1E1A1A' : id === 'lunettes_coeur' ? '#F27A9A' : '#FFFFFF';
  const lensOpacity = id === 'lunettes_soleil' ? 0.85 : id === 'lunettes_coeur' ? 0.7 : 0.18;
  // verres teintés : un par œil (lunettes 3D : rouge / bleu)
  const tint = (side: number): [string, number] | null =>
    id === 'lunettes_aviateur'
      ? ['#3E6B57', 0.8]
      : id === 'lunettes_3d'
        ? [side < 0 ? '#E2453C' : '#3C8BE2', 0.75]
        : null;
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
              <Ball
                color={lens}
                opacity={lensOpacity}
                finish="gloss"
                position={[-r * 0.35, r * 0.2, 0]}
                scale={[r * 0.55, r * 0.55, 0.01]}
              />
              <Ball
                color={lens}
                opacity={lensOpacity}
                finish="gloss"
                position={[r * 0.35, r * 0.2, 0]}
                scale={[r * 0.55, r * 0.55, 0.01]}
              />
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
              <Ring color={rim} finish="gloss" scale={[r, id === 'lunettes_aviateur' ? r * 0.85 : r, r * 0.6]} />
              <Ball
                color={tint(side)?.[0] ?? lens}
                opacity={tint(side)?.[1] ?? lensOpacity}
                finish="gloss"
                scale={[r * 0.95, (id === 'lunettes_aviateur' ? 0.82 : 0.95) * r, 0.01]}
              />
            </>
          )}
        </group>
      ))}
      {/* pont et branches */}
      <Cylinder
        color={rim}
        finish="gloss"
        scale={[0.012, spread * 2 - r * 1.8, 0.012]}
        rotation={[0, 0, Math.PI / 2]}
      />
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

/** Lunettes dessinées dans wardrobe-extras.tsx. */
const EXTRA_GLASSES = ['lunettes_nerd', 'lunettes_plongee', 'lunettes_disco', 'lunettes_nez'];

const GLASSES_RIM: Record<string, string> = {
  lunettes_coeur: '#D9455F',
  lunettes_soleil: '#1E1A1A',
  lunettes_etoiles: '#E2B43C',
  lunettes_aviateur: '#C9A040',
  lunettes_3d: '#FFFFFF',
};

/** Ce qui se porte sur les yeux sans être une paire de lunettes (ou presque). */
function specialGlasses({ id, spread, height, depth, size }: { id: string } & typeof EYE_DEFAULTS) {
  const r = size * 1.45;
  const z = depth + size * 0.75;
  // bandeau qui fait le tour de la tête (rayon ~0.5)
  const strap = (color: string) => (
    <Ring
      color={color}
      finish="matte"
      position={[0, 0, -z]}
      rotation={[Math.PI / 2 - 0.1, 0, 0]}
      scale={[0.52, 0.5, 0.25]}
    />
  );
  switch (id) {
    case 'monocle':
      return (
        <group position={[spread, height, z]} rotation={[0, 0.25, 0]}>
          <Ring color={GOLD} finish="gloss" scale={[r, r, r * 0.6]} />
          <Ball color="#FFFFFF" opacity={0.18} finish="gloss" scale={[r * 0.95, r * 0.95, 0.01]} />
          <Cylinder
            color={GOLD}
            finish="gloss"
            position={[r * 0.6, -r * 2.2, -0.04]}
            scale={[0.006, r * 2.6, 0.006]}
            rotation={[0, 0, 0.3]}
          />
        </group>
      );
    case 'lunettes_ski':
      return (
        <group position={[0, height, 0]}>
          {strap('#2B2B33')}
          <group position={[0, 0, z - size * 0.2]}>
            <Ball color="#F2F2F2" finish="gloss" scale={[spread + r * 1.3, r * 1.15, size * 0.5]} />
            <Ball
              color="#F29A3E"
              opacity={0.85}
              finish="gloss"
              position={[0, 0, size * 0.25]}
              scale={[spread + r * 1.1, r * 0.95, size * 0.4]}
            />
          </group>
        </group>
      );
    case 'masque':
      // bandeau noir de justicier : les yeux passent devant
      return (
        <group position={[0, height, 0]}>
          {strap('#1E1A1A')}
          <Ball
            color="#1E1A1A"
            finish="matte"
            position={[0, 0, depth - size * 0.15]}
            scale={[spread + size * 2.1, size * 1.55, size * 0.5]}
          />
          {[-1, 1].map((s) => (
            <Capsule
              key={s}
              color="#1E1A1A"
              finish="matte"
              position={[s * 0.12, -0.08, -0.45]}
              scale={[0.025, 0.1, 0.02]}
              rotation={[0.3, 0, s * 0.5]}
            />
          ))}
        </group>
      );
    case 'cache_oeil':
      return (
        <group position={[0, height, 0]}>
          <Ring
            color="#1E1A1A"
            finish="matte"
            position={[0, 0.05, -z * 0.1]}
            rotation={[Math.PI / 2 - 0.35, 0, 0.35]}
            scale={[0.52, 0.5, 0.12]}
          />
          <Ball
            color="#1E1A1A"
            finish="matte"
            position={[-spread, 0, z - size * 0.3]}
            rotation={[0, -0.25, 0]}
            scale={[r * 0.95, r * 0.9, size * 0.35]}
          />
        </group>
      );
    default:
      return EXTRA_GLASSES.includes(id) ? (
        <ExtraGlasses id={id} spread={spread} height={height} depth={depth} size={size} />
      ) : null;
  }
}

function NeckWear({ id }: { id: string }) {
  switch (id) {
    case 'foulard':
      return (
        <>
          <Ring color="#D9455F" finish="matte" scale={[0.19, 0.19, 0.45]} />
          {/* pointe du foulard sur le poitrail */}
          <Cone
            color="#D9455F"
            finish="matte"
            position={[0, -0.2, 0.06]}
            scale={[0.13, 0.16, 0.03]}
            rotation={[0.3, 0, Math.PI]}
          />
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
          <Cone
            color="#2B2B33"
            finish="matte"
            position={[-0.06, 0, 0]}
            scale={[0.06, 0.09, 0.035]}
            rotation={[0, 0, -Math.PI / 2]}
          />
          <Cone
            color="#2B2B33"
            finish="matte"
            position={[0.06, 0, 0]}
            scale={[0.06, 0.09, 0.035]}
            rotation={[0, 0, Math.PI / 2]}
          />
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
    case 'cravate':
      return (
        <>
          <Ring color="#FFFFFF" finish="matte" scale={[0.185, 0.185, 0.2]} />
          <group position={[0, -0.18, 0.1]} rotation={[0.35, 0, 0]}>
            <Ball color="#3F5FBF" finish="matte" scale={[0.035, 0.03, 0.025]} />
            <Cone
              color="#3F5FBF"
              finish="matte"
              position={[0, -0.11, 0]}
              scale={[0.05, 0.2, 0.015]}
              rotation={[0, 0, Math.PI]}
            />
            <Ball color="#F6CF4E" finish="matte" position={[0, -0.08, 0.01]} scale={[0.035, 0.008, 0.008]} />
          </group>
        </>
      );
    case 'medaille':
      return (
        <>
          <Ring color="#3F7FBF" finish="matte" scale={[0.185, 0.185, 0.25]} />
          <group position={[0, -0.23, 0.07]} rotation={[0.3, 0, 0]}>
            <Cylinder color={GOLD} finish="gloss" rotation={[Math.PI / 2, 0, 0]} scale={[0.06, 0.015, 0.06]} />
            <Ball color="#F6E08A" finish="glow" position={[0, 0, 0.01]} scale={[0.025, 0.025, 0.006]} />
          </group>
        </>
      );
    case 'lei':
      return (
        <>
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            return (
              <Ball
                key={i}
                color={['#F27A9A', '#F6CF4E', '#FFFFFF', '#F08A6A', '#C9A7F4'][i % 5]}
                finish="matte"
                position={[Math.cos(a) * 0.2, Math.sin(a) * 0.2 - 0.02, 0]}
                scale={[0.05, 0.05, 0.035]}
              />
            );
          })}
        </>
      );
    case 'bavoir':
      return (
        <>
          <Ring color="#9FD3E6" finish="matte" scale={[0.185, 0.185, 0.15]} />
          <Ball
            color="#FFFFFF"
            finish="matte"
            position={[0, -0.17, 0.08]}
            scale={[0.15, 0.14, 0.03]}
            rotation={[0.35, 0, 0]}
          />
          {[-1, 1].map((s) => (
            <Ball
              key={s}
              color="#F27A9A"
              finish="matte"
              position={[s * 0.02, -0.15, 0.11]}
              scale={[0.024, 0.024, 0.01]}
              rotation={[0.35, 0, 0]}
            />
          ))}
          <Cone
            color="#F27A9A"
            finish="matte"
            position={[0, -0.18, 0.105]}
            scale={[0.04, 0.035, 0.01]}
            rotation={[0.35, 0, Math.PI]}
          />
        </>
      );
    case 'chaine_or':
      return (
        <>
          <Ring color={GOLD} finish="gloss" scale={[0.19, 0.19, 0.4]} />
          <Ring
            color="#C99A2E"
            finish="gloss"
            position={[0, -0.01, 0.01]}
            scale={[0.192, 0.192, 0.15]}
            rotation={[0, 0, 0.2]}
          />
          <group position={[0, -0.24, 0.06]} rotation={[0.3, 0, 0]}>
            <Cylinder color={GOLD} finish="gloss" rotation={[Math.PI / 2, 0, 0]} scale={[0.05, 0.015, 0.05]} />
            <Ball color="#F6E08A" finish="glow" position={[0, 0, 0.01]} scale={[0.02, 0.02, 0.005]} />
          </group>
        </>
      );
    case 'sac_a_dos':
      return <Ring color="#B8443B" finish="matte" scale={[0.185, 0.185, 0.12]} />;
    case 'ailes_ange':
    case 'ailes_papillon':
      return null;
    case 'cape':
      return (
        <>
          <Ring color="#C0392B" finish="matte" scale={[0.18, 0.18, 0.25]} />
          <Ball color="#F6CF4E" finish="matte" position={[0, -0.03, 0.17]} scale={0.03} />
        </>
      );
    default:
      return <ExtraNeck id={id} />;
  }
}

/** Ce qui se porte sur le dos (repère : au-dessus du milieu du dos). */
function BackWear({ id }: { id: string }) {
  switch (id) {
    case 'cape':
      return <Cape />;
    case 'sac_a_dos':
      return (
        <group position={[0, 0.04, 0.02]}>
          <Ball color="#E2574C" finish="matte" scale={[0.17, 0.12, 0.2]} />
          <Ball color="#C9443A" finish="matte" position={[0, 0.02, -0.17]} scale={[0.11, 0.08, 0.06]} />
          <Ball color="#F6CF4E" finish="gloss" position={[0, 0.06, -0.21]} scale={0.015} />
          <Capsule
            color="#C9443A"
            finish="matte"
            position={[0, 0.12, 0]}
            scale={[0.02, 0.1, 0.02]}
            rotation={[Math.PI / 2, 0, 0]}
          />
        </group>
      );
    case 'ailes_ange':
      return (
        <group position={[0, 0.06, 0.1]} scale={1.7}>
          {[-1, 1].map((s) => (
            // aile repliée vers l'arrière et relevée : plumes en éventail
            <group key={s} position={[s * 0.1, 0.02, 0]} rotation={[-0.5, s * 0.5, s * -0.35]}>
              {[0, 1, 2, 3, 4].map((i) => (
                <Ball
                  key={i}
                  color={i % 2 ? '#F4F1EA' : '#FFFFFF'}
                  position={[s * 0.06, 0.06 + i * 0.03, -0.04 - i * 0.07]}
                  scale={[0.025, 0.12 - i * 0.012, 0.07]}
                  rotation={[-0.3 - i * 0.15, 0, 0]}
                />
              ))}
            </group>
          ))}
        </group>
      );
    case 'ailes_papillon':
      return (
        <group position={[0, 0.04, 0.05]}>
          {[-1, 1].map((s) => (
            <group key={s} rotation={[0, 0, s * -0.4]}>
              <Ball
                color="#C9A7F4"
                opacity={0.8}
                finish="gloss"
                position={[s * 0.18, 0.14, 0.04]}
                scale={[0.16, 0.14, 0.012]}
                rotation={[0.3, 0, s * 0.5]}
              />
              <Ball
                color="#9FD3E6"
                opacity={0.8}
                finish="gloss"
                position={[s * 0.14, 0.03, -0.1]}
                scale={[0.1, 0.09, 0.012]}
                rotation={[0.3, 0, s * -0.3]}
              />
              <Ball
                color="#F6CF4E"
                finish="glow"
                position={[s * 0.2, 0.16, 0.05]}
                scale={[0.035, 0.035, 0.014]}
                rotation={[0.3, 0, 0]}
              />
            </group>
          ))}
        </group>
      );
    default:
      return <ExtraBack id={id} />;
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
      <Cone
        color="#F6CF4E"
        finish="gloss"
        position={[0, 0.07, -0.08]}
        rotation={[-Math.PI / 2, 0, 0.5]}
        scale={[0.06, 0.12, 0.01]}
      />
    </>
  );
}
