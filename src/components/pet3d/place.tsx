import { useFrame } from '@react-three/fiber/native';
import { memo, useRef } from 'react';
import * as THREE from 'three';

import { Ball, Capsule, Cone, Cylinder, GEO, mat, Ring } from './parts';
import {
  EXTRA_BEDS,
  EXTRA_DECOR_AT,
  EXTRA_INDOOR,
  EXTRA_PLACES,
  ExtraBackdrop,
  ExtraBed,
  ExtraDecorationModel,
} from './extras';
import { INDOOR, MORE_DECOR_AT, MORE_PLACES, MoreBackdrop, MoreBed, MoreDecorationModel } from './scenes';

type V3 = [number, number, number];

/**
 * Ambiance de chaque lieu : ciel en dégradé (haut → horizon), sol jusqu'à l'horizon,
 * brume de la couleur de l'horizon et lumières.
 */
export type PlaceLook = {
  skyTop: string;
  horizon: string;
  floor: string;
  /** Zone de jeu (tapis, carré d'herbe…), un peu plus claire que le sol. */
  patch: string;
  light: { sky: string; ground: string; hemi: number; sun: string; sunI: number; fill: number };
};

export const PLACES: Record<string, PlaceLook> = {
  salon: {
    skyTop: '#F3E4D0',
    horizon: '#FBF3E6',
    floor: '#D7B18A',
    patch: '#EFE2CC',
    light: { sky: '#FFF6E8', ground: '#D8C3A5', hemi: 1.1, sun: '#FFF1DE', sunI: 1.5, fill: 0.4 },
  },
  jardin: {
    skyTop: '#7FBDE6',
    horizon: '#E6F3F8',
    floor: '#93BF7F',
    patch: '#A8CF94',
    light: { sky: '#FFFBEA', ground: '#8DB57A', hemi: 1.15, sun: '#FFF3D6', sunI: 1.8, fill: 0.35 },
  },
  plage: {
    skyTop: '#5FB4E3',
    horizon: '#FCE9CC',
    floor: '#EFD9A7',
    patch: '#F4E3BC',
    light: { sky: '#FFF8EC', ground: '#E8D2A0', hemi: 1.15, sun: '#FFE9C4', sunI: 1.9, fill: 0.35 },
  },
  nuit: {
    skyTop: '#0E1433',
    horizon: '#3A4678',
    floor: '#2C3A4E',
    patch: '#364761',
    light: { sky: '#B7C6F0', ground: '#3A4A6A', hemi: 1.15, sun: '#E2E8FF', sunI: 1.7, fill: 0.4 },
  },
  automne: {
    skyTop: '#E9A86B',
    horizon: '#FBE3C4',
    floor: '#B7925A',
    patch: '#C9A46A',
    light: { sky: '#FFE9CC', ground: '#B7925A', hemi: 1.1, sun: '#FFD9A8', sunI: 1.7, fill: 0.35 },
  },
  espace: {
    skyTop: '#04050E',
    horizon: '#241B52',
    floor: '#5B5675',
    patch: '#6E6890',
    light: { sky: '#C9C2FF', ground: '#3A345A', hemi: 1.15, sun: '#E8E4FF', sunI: 1.6, fill: 0.45 },
  },
  noel: {
    skyTop: '#A9C0DA',
    horizon: '#EEF3F9',
    floor: '#E9EFF6',
    patch: '#F6F9FC',
    light: { sky: '#F4F8FF', ground: '#D9E3EE', hemi: 1.05, sun: '#FFF4E6', sunI: 1.3, fill: 0.45 },
  },
  ...MORE_PLACES,
  ...EXTRA_PLACES,
};

const isIndoor = (id: string) => INDOOR.has(id) || EXTRA_INDOOR.includes(id);

export function placeLook(id: string): PlaceLook {
  return PLACES[id] ?? PLACES.salon;
}

const skyCache = new Map<string, THREE.BufferGeometry>();
/** Grande sphère vue de l'intérieur, couleurs par sommet : `top` au zénith, `horizon` en bas. */
function skyGeometry(top: string, horizon: string) {
  const key = `${top}-${horizon}`;
  let g = skyCache.get(key);
  if (!g) {
    g = new THREE.SphereGeometry(40, 32, 16);
    const pos = g.getAttribute('position');
    const a = new THREE.Color(horizon);
    const b = new THREE.Color(top);
    const c = new THREE.Color();
    const colors: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      const t = THREE.MathUtils.smoothstep(pos.getY(i) / 40, -0.02, 0.45);
      c.copy(a).lerp(b, t);
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    skyCache.set(key, g);
  }
  return g;
}

const skyMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false });

/** Lumières et brume du lieu (dans le Canvas). */
export function PlaceLights({ id }: { id: string }) {
  const { light, horizon } = placeLook(id);
  return (
    <>
      <fog attach="fog" args={[horizon, isIndoor(id) ? 30 : 9, isIndoor(id) ? 60 : 26]} />
      <hemisphereLight args={[light.sky, light.ground, light.hemi]} />
      <directionalLight position={[2.5, 4, 3]} intensity={light.sunI} color={light.sun} />
      <directionalLight position={[-3, 2, -2]} intensity={light.fill} color="#DCE6D6" />
      {/* contre-jour : fait briller le contour des poils */}
      <directionalLight position={[0.5, 2.5, -4]} intensity={0.7} color={light.sun} />
    </>
  );
}

/** Tout le décor du lieu : ciel, sol, zone de jeu et paysage de fond. */
export const Backdrop = memo(function Backdrop({ id }: { id: string }) {
  const look = placeLook(id);
  return (
    <>
      <mesh geometry={skyGeometry(look.skyTop, look.horizon)} material={skyMaterial} />
      {/* sol jusqu'à l'horizon */}
      <mesh
        geometry={GEO.disc}
        material={mat(look.floor)}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.004, 0]}
        scale={35}
      />
      {id === 'salon' ? <Living /> : null}
      {id === 'jardin' ? <Garden patch={look.patch} /> : null}
      {id === 'plage' ? <Beach patch={look.patch} /> : null}
      {id === 'nuit' ? <Night patch={look.patch} /> : null}
      {id === 'noel' ? <Snow patch={look.patch} /> : null}
      {id === 'automne' ? <Autumn patch={look.patch} /> : null}
      {id === 'espace' ? <Space patch={look.patch} /> : null}
      <MoreBackdrop id={id} patch={look.patch} />
      <ExtraBackdrop id={id} patch={look.patch} />
    </>
  );
});

function Patch({ color, scale = 1.25 }: { color: string; scale?: number }) {
  return <mesh geometry={GEO.disc} material={mat(color)} rotation={[-Math.PI / 2, 0, 0]} scale={scale} />;
}

// Petit nombre pseudo-aléatoire stable (même décor à chaque ouverture).
function rand(i: number, salt = 1) {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Salon : parquet, tapis rond à motifs, mur crème avec fenêtre, rideaux et cadre. */
function Living() {
  return (
    <>
      {/* lames de parquet */}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh
          key={i}
          geometry={GEO.box}
          material={mat(i % 2 ? '#CFA77F' : '#DDB893')}
          position={[-6.5 + i, -0.003, -1]}
          scale={[0.98, 0.004, 12]}
        />
      ))}
      {/* tapis rond : bordure terracotta, motif, centre crème */}
      <Patch color="#C96F4A" scale={1.32} />
      <mesh
        geometry={GEO.disc}
        material={mat('#F3E6D0')}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.001, 0]}
        scale={1.22}
      />
      <mesh
        geometry={GEO.torus}
        material={mat('#E7C9A6')}
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 0.002, 0]}
        scale={[0.9, 0.9, 0.05]}
      />
      {/* mur */}
      <mesh geometry={GEO.box} material={mat('#F4E5D2')} position={[0, 2, -3.2]} scale={[18, 4, 0.1]} />
      <mesh geometry={GEO.box} material={mat('#E6CFB3')} position={[0, 0.35, -3.13]} scale={[18, 0.7, 0.06]} />
      <mesh geometry={GEO.box} material={mat('#FFFFFF')} position={[0, 0.72, -3.1]} scale={[18, 0.05, 0.08]} />
      {/* fenêtre */}
      <group position={[1.3, 1.9, -3.1]}>
        <mesh geometry={GEO.box} material={mat('#FFFFFF')} scale={[1.5, 1.15, 0.06]} />
        <mesh
          geometry={GEO.box}
          material={mat('#BFE0F2', 1, 'glow')}
          position={[0, 0, 0.02]}
          scale={[1.35, 1.0, 0.04]}
        />
        <mesh geometry={GEO.box} material={mat('#FFFFFF')} position={[0, 0, 0.05]} scale={[0.05, 1.0, 0.04]} />
        <mesh geometry={GEO.box} material={mat('#FFFFFF')} position={[0, 0, 0.05]} scale={[1.35, 0.05, 0.04]} />
        {[-1, 1].map((s) => (
          <Capsule
            key={s}
            color="#C96F4A"
            finish="matte"
            position={[s * 0.72, -0.05, 0.12]}
            scale={[0.14, 0.45, 0.06]}
          />
        ))}
      </group>
      {/* cadre avec un cœur */}
      <group position={[-1.5, 2.0, -3.1]}>
        <mesh geometry={GEO.box} material={mat('#B9875A')} scale={[0.7, 0.55, 0.05]} />
        <mesh geometry={GEO.box} material={mat('#FBF5EC')} position={[0, 0, 0.02]} scale={[0.58, 0.44, 0.04]} />
        <Ball color="#C96F4A" finish="matte" position={[-0.06, 0.03, 0.05]} scale={[0.08, 0.08, 0.02]} />
        <Ball color="#C96F4A" finish="matte" position={[0.06, 0.03, 0.05]} scale={[0.08, 0.08, 0.02]} />
        <Cone
          color="#C96F4A"
          finish="matte"
          position={[0, -0.07, 0.05]}
          scale={[0.13, 0.13, 0.02]}
          rotation={[0, 0, Math.PI]}
        />
      </group>
    </>
  );
}

function Tree({ at, size = 1 }: { at: V3; size?: number }) {
  return (
    <group position={at} scale={size}>
      <Cylinder color="#8A6343" finish="matte" position={[0, 0.45, 0]} scale={[0.09, 0.9, 0.09]} />
      <Ball color="#6FA25D" finish="matte" position={[0, 1.15, 0]} scale={[0.5, 0.45, 0.5]} />
      <Ball color="#7DB06A" finish="matte" position={[0.25, 1.35, 0.1]} scale={0.32} />
      <Ball color="#649656" finish="matte" position={[-0.25, 1.3, -0.05]} scale={0.34} />
    </group>
  );
}

function Cloud({ at, size = 1 }: { at: V3; size?: number }) {
  return (
    <group position={at} scale={size}>
      <Ball color="#FFFFFF" finish="glow" scale={[0.6, 0.35, 0.3]} />
      <Ball color="#FFFFFF" finish="glow" position={[0.45, -0.08, 0]} scale={[0.4, 0.26, 0.25]} />
      <Ball color="#FFFFFF" finish="glow" position={[-0.45, -0.1, 0]} scale={[0.38, 0.22, 0.25]} />
    </group>
  );
}

/** Jardin : herbe, fleurs, collines, arbres, nuages et soleil. */
function Garden({ patch }: { patch: string }) {
  const flowers = ['#F4A7C0', '#F6CF4E', '#FFFFFF', '#C9A7F4', '#F08A6A'];
  return (
    <>
      <Patch color={patch} />
      {/* collines au loin */}
      <Ball color="#86B472" finish="matte" position={[-5, -1.4, -9]} scale={[5, 2.6, 2]} />
      <Ball color="#7AA968" finish="matte" position={[4, -1.6, -10]} scale={[6, 3, 2]} />
      <Ball color="#8FBD7B" finish="matte" position={[0, -2.2, -12]} scale={[7, 3.2, 2]} />
      <Tree at={[-2.3, 0, -2.6]} size={1.1} />
      <Tree at={[2.4, 0, -3.2]} size={1.25} />
      <Tree at={[-3.4, 0, -4.5]} size={1.3} />
      {/* haie basse */}
      {Array.from({ length: 9 }, (_, i) => (
        <Ball
          key={i}
          color={i % 2 ? '#6E9E5E' : '#78A866'}
          finish="matte"
          position={[-4 + i, 0.18, -2.1 - rand(i) * 0.3]}
          scale={[0.55, 0.3, 0.3]}
        />
      ))}
      {/* fleurs et touffes d'herbe autour */}
      {Array.from({ length: 26 }, (_, i) => {
        const a = rand(i, 2) * Math.PI * 2;
        const r = 1.35 + rand(i, 3) * 0.8;
        return (
          <group key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r * 0.8]}>
            <Cone
              color="#6E9E5E"
              finish="matte"
              position={[0, 0.06, 0]}
              scale={[0.03, 0.13, 0.03]}
              rotation={[0, 0, 0.2]}
            />
            <Cone
              color="#7FAE6A"
              finish="matte"
              position={[0.03, 0.05, 0]}
              scale={[0.025, 0.1, 0.025]}
              rotation={[0, 0, -0.3]}
            />
            {i % 2 === 0 ? (
              <Ball color={flowers[i % flowers.length]} finish="matte" position={[0, 0.14, 0]} scale={0.04} />
            ) : null}
          </group>
        );
      })}
      <Ball color="#FFE89A" finish="glow" position={[3.2, 3.6, -10]} scale={0.6} />
      <Cloud at={[-2.2, 2.9, -8]} size={1.1} />
      <Cloud at={[1.2, 3.4, -9]} size={0.8} />
    </>
  );
}

/** Plage : sable, mer avec écume, palmier, parasol et serviette, soleil bas. */
function Beach({ patch }: { patch: string }) {
  return (
    <>
      <Patch color={patch} />
      {/* mer jusqu'à l'horizon + écume */}
      <mesh geometry={GEO.box} material={mat('#4FB0D3', 1, 'gloss')} position={[0, 0.0, -19]} scale={[80, 0.02, 30]} />
      <mesh
        geometry={GEO.box}
        material={mat('#8ED3E6', 1, 'gloss')}
        position={[0, 0.005, -3.6]}
        scale={[80, 0.02, 1.2]}
      />
      <mesh geometry={GEO.box} material={mat('#FFFFFF')} position={[0, 0.01, -2.95]} scale={[80, 0.02, 0.18]} />
      {/* palmier */}
      <group position={[-2.1, 0, -1.8]}>
        {Array.from({ length: 9 }, (_, i) => (
          <Ball
            key={i}
            color={i % 2 ? '#A97C52' : '#B98B5F'}
            finish="matte"
            position={[i * 0.05 + i * i * 0.006, 0.12 + i * 0.2, 0]}
            scale={[0.11, 0.12, 0.11]}
          />
        ))}
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <Capsule
              key={i}
              color={i % 2 ? '#4F9A55' : '#5DAE62'}
              finish="matte"
              position={[0.9 + Math.cos(a) * 0.45, 1.85, Math.sin(a) * 0.45]}
              scale={[0.12, 0.3, 0.03]}
              rotation={[Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1]}
            />
          );
        })}
        <Ball color="#6B4A2B" finish="matte" position={[0.85, 1.75, 0.08]} scale={0.07} />
      </group>
      {/* parasol et serviette */}
      <group position={[2.3, 0, -2.0]} scale={0.8}>
        <Cylinder color="#FFFFFF" finish="matte" position={[0, 0.6, 0]} scale={[0.025, 1.2, 0.025]} />
        {Array.from({ length: 8 }, (_, i) => (
          <Cone
            key={i}
            color={i % 2 ? '#FFFFFF' : '#E2574C'}
            finish="matte"
            position={[0, 1.25, 0]}
            scale={[0.75, 0.3, 0.75]}
            rotation={[0, (i / 8) * Math.PI * 2, 0]}
          />
        ))}
        <mesh
          geometry={GEO.box}
          material={mat('#4FA3D9')}
          position={[-0.3, 0.01, 0.5]}
          rotation={[0, 0.3, 0]}
          scale={[0.8, 0.01, 1.4]}
        />
      </group>
      <Ball color="#FFE0A0" finish="glow" position={[-2.5, 1.4, -14]} scale={1} />
      <Cloud at={[2.5, 3.2, -10]} size={0.9} />
    </>
  );
}

/** Nuit étoilée : ciel profond, lune, étoiles, collines sombres et lucioles qui clignotent. */
function Night({ patch }: { patch: string }) {
  return (
    <>
      <Patch color={patch} />
      <Ball color="#1F2A44" finish="matte" position={[-5, -1.5, -9]} scale={[5, 2.6, 2]} />
      <Ball color="#1A2440" finish="matte" position={[4, -1.7, -10]} scale={[6, 3, 2]} />
      <Ball color="#FFF4C8" finish="glow" position={[-2.2, 3.4, -10]} scale={0.55} />
      <Ball color="#FFF4C8" finish="glow" opacity={0.18} position={[-2.2, 3.4, -10.2]} scale={0.95} />
      {Array.from({ length: 45 }, (_, i) => (
        <Ball
          key={i}
          color={i % 5 === 0 ? '#CFE0FF' : '#FFF8DC'}
          finish="glow"
          position={[(rand(i, 4) - 0.5) * 14, 1.6 + rand(i, 5) * 4, -10 - rand(i, 6) * 2]}
          scale={0.025 + rand(i, 7) * 0.035}
        />
      ))}
      <Tree at={[-2.4, 0, -2.8]} size={1.1} />
      <Tree at={[2.5, 0, -3.4]} size={1.25} />
      <Fireflies />
    </>
  );
}

/** Lucioles : petites lumières qui flottent et clignotent. */
function Fireflies() {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    group.current?.children.forEach((child, i) => {
      child.position.y = 0.35 + rand(i, 8) * 0.8 + Math.sin(t * (0.6 + rand(i, 9)) + i) * 0.12;
      child.position.x = Math.cos(i * 1.7) * (1.3 + rand(i, 10) * 0.9) + Math.sin(t * 0.4 + i) * 0.1;
      const s = 0.02 + Math.max(0, Math.sin(t * 2 + i * 1.3)) * 0.025;
      child.scale.setScalar(s);
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: 14 }, (_, i) => (
        <Ball key={i} color="#F6E27A" finish="glow" position={[0, 0.5, Math.sin(i * 1.7) * 1.4 - 0.3]} scale={0.03} />
      ))}
    </group>
  );
}

function SnowyPine({ at, size = 1 }: { at: V3; size?: number }) {
  return (
    <group position={at} scale={size}>
      <Cylinder color="#6B4A2B" finish="matte" position={[0, 0.12, 0]} scale={[0.07, 0.24, 0.07]} />
      {[0, 1, 2].map((i) => (
        <group key={i} position={[0, 0.45 + i * 0.32, 0]}>
          <Cone color="#3E7A4E" finish="matte" scale={[0.55 - i * 0.14, 0.5, 0.55 - i * 0.14]} />
          <Cone color="#FFFFFF" finish="matte" position={[0, 0.12, 0]} scale={[0.36 - i * 0.1, 0.27, 0.36 - i * 0.1]} />
        </group>
      ))}
    </group>
  );
}

/** Noël sous la neige : sapins enneigés, bonhomme de neige, cadeaux et neige qui tombe. */
function Snow({ patch }: { patch: string }) {
  return (
    <>
      <Patch color={patch} />
      <Ball color="#E8EEF6" finish="matte" position={[-5, -1.4, -9]} scale={[5, 2.6, 2]} />
      <Ball color="#DFE7F1" finish="matte" position={[4, -1.6, -10]} scale={[6, 3, 2]} />
      <SnowyPine at={[-2.3, 0, -2.5]} size={1.2} />
      <SnowyPine at={[-3.3, 0, -4]} size={1.5} />
      <SnowyPine at={[2.6, 0, -3]} size={1.4} />
      <SnowyPine at={[1.4, 0, -4.6]} size={1.1} />
      {/* bonhomme de neige */}
      <group position={[1.9, 0, -1.5]}>
        <Ball color="#FFFFFF" position={[0, 0.25, 0]} scale={0.27} />
        <Ball color="#FFFFFF" position={[0, 0.62, 0]} scale={0.19} />
        <Ball color="#FFFFFF" position={[0, 0.9, 0]} scale={0.13} />
        <Cone
          color="#F08A3A"
          finish="matte"
          position={[0, 0.9, 0.16]}
          scale={[0.025, 0.12, 0.025]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Ball color="#2B2B33" finish="gloss" position={[-0.045, 0.94, 0.11]} scale={0.018} />
        <Ball color="#2B2B33" finish="gloss" position={[0.045, 0.94, 0.11]} scale={0.018} />
        <Ring
          color="#D33A3A"
          finish="matte"
          position={[0, 0.77, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.15, 0.15, 0.4]}
        />
        <Cylinder color="#2B2B33" finish="matte" position={[0, 1.05, 0]} scale={[0.11, 0.12, 0.11]} />
      </group>
      {/* cadeaux */}
      {(
        [
          [-1.7, -1.4, '#D33A3A'],
          [-1.45, -1.65, '#3F7FBF'],
        ] as const
      ).map(([x, z, color], i) => (
        <group key={i} position={[x, 0.09, z]} rotation={[0, 0.5 * i, 0]}>
          <mesh geometry={GEO.cylinder} material={mat(color)} scale={[0.12, 0.18, 0.12]} />
          <Cylinder color="#F6CF4E" finish="matte" scale={[0.122, 0.04, 0.122]} />
          <Ball color="#F6CF4E" finish="matte" position={[0, 0.1, 0]} scale={0.035} />
        </group>
      ))}
      <Snowfall />
    </>
  );
}

/** Flocons qui tombent doucement en boucle. */
function Snowfall() {
  return <Falling colors={['#FFFFFF']} count={60} />;
}

/** Petites choses qui tombent en boucle en se balançant (flocons, feuilles…). */
function Falling({ colors, count, flat = false }: { colors: string[]; count: number; flat?: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    group.current?.children.forEach((child, i) => {
      const fall = (t * (0.18 + rand(i, 11) * 0.12) + rand(i, 12) * 3) % 3;
      child.position.y = 3 - fall;
      child.position.x = (rand(i, 13) - 0.5) * 6 + Math.sin(t * 0.8 + i) * (flat ? 0.3 : 0.12);
      if (flat) child.rotation.set(Math.sin(t * 1.5 + i) * 0.8, t * 0.6 + i, Math.cos(t * 1.2 + i) * 0.8);
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: count }, (_, i) => (
        <Ball
          key={i}
          color={colors[i % colors.length]}
          finish={flat ? 'matte' : 'glow'}
          position={[0, 2, -0.5 - rand(i, 14) * 3]}
          scale={flat ? [0.05, 0.008, 0.035] : 0.018 + rand(i, 15) * 0.015}
        />
      ))}
    </group>
  );
}

function AutumnTree({ at, size = 1, color }: { at: V3; size?: number; color: string }) {
  return (
    <group position={at} scale={size}>
      <Cylinder color="#7A5236" finish="matte" position={[0, 0.45, 0]} scale={[0.09, 0.9, 0.09]} />
      <Ball color={color} finish="matte" position={[0, 1.15, 0]} scale={[0.5, 0.45, 0.5]} />
      <Ball
        color={color === '#D9692E' ? '#E9A23B' : '#D9692E'}
        finish="matte"
        position={[0.25, 1.35, 0.1]}
        scale={0.32}
      />
      <Ball color="#C0392B" finish="matte" position={[-0.25, 1.3, -0.05]} scale={0.3} />
    </group>
  );
}

/** Forêt d'automne : arbres roux, tas de feuilles, champignons et feuilles qui tombent. */
function Autumn({ patch }: { patch: string }) {
  return (
    <>
      <Patch color={patch} />
      <Ball color="#A9844F" finish="matte" position={[-5, -1.4, -9]} scale={[5, 2.6, 2]} />
      <Ball color="#9C7A48" finish="matte" position={[4, -1.6, -10]} scale={[6, 3, 2]} />
      <AutumnTree at={[-2.3, 0, -2.6]} size={1.15} color="#D9692E" />
      <AutumnTree at={[2.4, 0, -3.1]} size={1.3} color="#E9A23B" />
      <AutumnTree at={[-3.4, 0, -4.6]} size={1.4} color="#C0392B" />
      <AutumnTree at={[0.6, 0, -5.5]} size={1.5} color="#D9692E" />
      {/* tas de feuilles et champignons autour */}
      {Array.from({ length: 10 }, (_, i) => {
        const a = rand(i, 21) * Math.PI * 2;
        const r = 1.35 + rand(i, 22) * 0.7;
        return (
          <Ball
            key={i}
            color={['#D9692E', '#E9A23B', '#C0392B'][i % 3]}
            finish="matte"
            position={[Math.cos(a) * r, 0.02, Math.sin(a) * r * 0.8]}
            scale={[0.16, 0.04, 0.12]}
          />
        );
      })}
      {[
        [1.6, 0.6],
        [-1.7, 0.3],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Cylinder color="#FBF1DE" finish="matte" position={[0, 0.06, 0]} scale={[0.03, 0.12, 0.03]} />
          <Ball color="#C0392B" finish="matte" position={[0, 0.13, 0]} scale={[0.09, 0.05, 0.09]} />
          <Ball color="#FFFFFF" finish="matte" position={[0.04, 0.16, 0.03]} scale={0.012} />
        </group>
      ))}
      <Falling colors={['#D9692E', '#E9A23B', '#C0392B']} count={24} flat />
    </>
  );
}

/** Dans les étoiles : sol lunaire, planètes, étoiles et une petite fusée. */
function Space({ patch }: { patch: string }) {
  return (
    <>
      <Patch color={patch} />
      {/* cratères */}
      {[
        [1.7, -0.6, 0.35],
        [-1.6, 0.5, 0.25],
        [-0.9, -2.2, 0.5],
        [2.4, -2.5, 0.45],
      ].map(([x, z, r], i) => (
        <Ring
          key={i}
          color="#4B4664"
          finish="matte"
          position={[x, 0.01, z]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[r, r, 0.6]}
        />
      ))}
      {Array.from({ length: 60 }, (_, i) => (
        <Ball
          key={i}
          color={i % 6 === 0 ? '#CFE0FF' : '#FFF8DC'}
          finish="glow"
          position={[(rand(i, 31) - 0.5) * 16, 0.8 + rand(i, 32) * 5, -9 - rand(i, 33) * 3]}
          scale={0.02 + rand(i, 34) * 0.035}
        />
      ))}
      {/* planète à anneaux */}
      <group position={[2.4, 3.1, -9]} rotation={[0.3, 0, 0.35]}>
        <Ball color="#E9A86B" finish="glow" scale={0.55} />
        <Ring color="#F6D9A8" finish="glow" rotation={[Math.PI / 2, 0, 0]} scale={[0.95, 0.95, 0.15]} />
      </group>
      {/* Terre au loin */}
      <Ball color="#4F8FD9" finish="glow" position={[-2.6, 2.6, -10]} scale={0.4} />
      <Ball color="#74C27E" finish="glow" position={[-2.5, 2.7, -9.65]} scale={[0.18, 0.12, 0.05]} />
      {/* petite fusée */}
      <group position={[-2.1, 0, -1.7]} rotation={[0, 0.4, 0]}>
        <Cylinder color="#F3F1F7" finish="gloss" position={[0, 0.45, 0]} scale={[0.14, 0.6, 0.14]} />
        <Cone color="#D9455F" finish="gloss" position={[0, 0.9, 0]} scale={[0.14, 0.3, 0.14]} />
        <Ball color="#4F8FD9" finish="gloss" position={[0, 0.55, 0.12]} scale={[0.06, 0.06, 0.03]} />
        {[0, 1, 2].map((i) => (
          <Cone
            key={i}
            color="#D9455F"
            finish="gloss"
            position={[Math.sin((i / 3) * Math.PI * 2) * 0.14, 0.18, Math.cos((i / 3) * Math.PI * 2) * 0.14]}
            rotation={[0, (i / 3) * Math.PI * 2, 0]}
            scale={[0.06, 0.2, 0.02]}
          />
        ))}
      </group>
    </>
  );
}

/** Son panier, selon le modèle acheté. Le creux est à la hauteur `BED_HEIGHT` de la scène. */
export const BedModel = memo(function BedModel({ id }: { id: string }) {
  switch (id) {
    case 'osier':
      return (
        <>
          <Ball color="#B98A52" finish="matte" position={[0, 0.03, 0]} scale={[0.62, 0.05, 0.48]} />
          <Ring
            color="#A87A44"
            finish="matte"
            position={[0, 0.1, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.58, 0.45, 0.9]}
          />
          <Ring
            color="#C79A60"
            finish="matte"
            position={[0, 0.16, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.56, 0.43, 0.7]}
          />
          <Ball color="#F2E3C9" finish="matte" position={[0, 0.07, 0]} scale={[0.5, 0.05, 0.37]} />
        </>
      );
    case 'nuage':
      return (
        <>
          {[
            [0, 0, 0.5, 0.42],
            [-0.35, 0.15, 0.3, 0.25],
            [0.35, 0.15, 0.3, 0.25],
            [-0.3, -0.2, 0.28, 0.24],
            [0.3, -0.2, 0.28, 0.24],
            [0, 0.3, 0.3, 0.22],
          ].map(([x, z, sx, sz], i) => (
            <Ball key={i} color="#FFFFFF" position={[x, 0.06, z]} scale={[sx, 0.09, sz]} />
          ))}
          <Ball color="#DDEBF7" position={[0, 0.08, 0]} scale={[0.42, 0.05, 0.32]} />
        </>
      );
    case 'royal':
      return <Castle />;
    case 'coeur':
      return (
        <group rotation={[0, 0, 0]}>
          {/* deux lobes + une pointe vers l'avant */}
          <Ball color="#E2557A" position={[-0.22, 0.06, -0.12]} scale={[0.36, 0.09, 0.32]} />
          <Ball color="#E2557A" position={[0.22, 0.06, -0.12]} scale={[0.36, 0.09, 0.32]} />
          <Ball color="#E2557A" position={[0, 0.06, 0.18]} scale={[0.34, 0.09, 0.3]} />
          <Ball color="#F4A7C0" position={[0, 0.09, 0]} scale={[0.4, 0.05, 0.3]} />
        </group>
      );
    case 'tipi':
      return (
        <>
          <Ball color="#F2E3C9" finish="matte" position={[0, 0.05, 0]} scale={[0.5, 0.07, 0.4]} />
          {/* toile de tipi derrière (ouverte vers l'avant) */}
          <group position={[0, 0, -0.2]}>
            <Cone color="#F6E3B4" finish="matte" position={[0, 0.55, 0]} scale={[0.6, 1.1, 0.45]} />
            {[-1, 0, 1].map((i) => (
              <Cone
                key={i}
                color={i ? '#E2B43C' : '#C96F4A'}
                finish="matte"
                position={[i * 0.1, 0.62, 0.1]}
                scale={[0.03, 0.06, 0.03]}
              />
            ))}
            {[-0.15, 0, 0.15].map((x) => (
              <Cylinder key={x} color="#8A6343" finish="matte" position={[x, 1.15, 0]} scale={[0.015, 0.25, 0.015]} />
            ))}
          </group>
        </>
      );
    case 'niche':
    case 'coquillage':
    case 'igloo':
    case 'champignon':
    case 'donut':
    case 'nid':
      return <MoreBed id={id} />;
    default:
      if (EXTRA_BEDS.includes(id)) return <ExtraBed id={id} />;
      return (
        <>
          <Ball color="#A9C2A3" finish="matte" position={[0, 0.05, 0]} scale={[0.6, 0.08, 0.46]} />
          <Ball color="#FFF4E3" finish="matte" position={[0, 0.075, 0]} scale={[0.47, 0.05, 0.35]} />
        </>
      );
  }
});

/** Demi-anneau (arche de porte). */
const HALF_RING = new THREE.TorusGeometry(1, 0.14, 10, 24, Math.PI);
const STONE = '#EDE3D1';
const STONE_DARK = '#D8CBB2';

/** Château : murs crénelés, porte ouverte vers l'avant, 4 tours à toits pointus ; un coussin rouge dedans. */
function Castle() {
  const wallH = 0.34;
  const wall = (x: number, z: number, w: number, d: number, key: string) => (
    <group key={key}>
      <mesh geometry={GEO.box} material={mat(STONE)} position={[x, wallH / 2, z]} scale={[w, wallH, d]} />
      {/* créneaux */}
      {Array.from({ length: Math.max(1, Math.round(Math.max(w, d) / 0.16)) }, (_, i) => {
        const n = Math.max(1, Math.round(Math.max(w, d) / 0.16));
        const f = (i + 0.5) / n - 0.5;
        return (
          <mesh
            key={i}
            geometry={GEO.box}
            material={mat(STONE_DARK)}
            position={[x + (w > d ? f * w : 0), wallH + 0.04, z + (w > d ? 0 : f * d)]}
            scale={[w > d ? 0.07 : d > w ? 0.09 : 0.07, 0.08, w > d ? 0.09 : 0.07]}
          />
        );
      })}
    </group>
  );
  return (
    <>
      {/* coussin à l'intérieur */}
      <Ball color="#9E2B3A" position={[0, 0.05, 0]} scale={[0.5, 0.08, 0.4]} />
      <Ball color="#C2475A" position={[0, 0.08, 0]} scale={[0.4, 0.05, 0.3]} />
      {/* murs : fond, côtés, et façade avec une grande porte au milieu */}
      {wall(0, -0.55, 1.36, 0.08, 'back')}
      {wall(-0.68, 0, 0.08, 1.1, 'left')}
      {wall(0.68, 0, 0.08, 1.1, 'right')}
      {wall(-0.46, 0.55, 0.44, 0.08, 'front-left')}
      {wall(0.46, 0.55, 0.44, 0.08, 'front-right')}
      {/* arche de la porte */}
      <mesh
        geometry={HALF_RING}
        material={mat(STONE_DARK)}
        position={[0, wallH * 0.55, 0.55]}
        scale={[0.24, 0.24, 0.45]}
      />
      {/* tours */}
      {(
        [
          [-0.68, -0.55],
          [0.68, -0.55],
          [-0.68, 0.55],
          [0.68, 0.55],
        ] as const
      ).map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Cylinder color={STONE} finish="matte" position={[0, 0.3, 0]} scale={[0.13, 0.6, 0.13]} />
          <Cone color="#C2475A" finish="matte" position={[0, 0.74, 0]} scale={[0.17, 0.28, 0.17]} />
          <Cylinder color="#8A6343" finish="matte" position={[0, 0.95, 0]} scale={[0.008, 0.16, 0.008]} />
          <mesh
            geometry={GEO.box}
            material={mat(i % 2 ? '#E2B43C' : '#4F8FD9')}
            position={[0.045, 0.99, 0]}
            scale={[0.08, 0.05, 0.005]}
          />
          {/* fenêtre */}
          <mesh
            geometry={GEO.box}
            material={mat('#3A2A22')}
            position={[0, 0.42, z > 0 ? 0.128 : -0.128]}
            scale={[0.04, 0.07, 0.01]}
          />
        </group>
      ))}
    </>
  );
}

/** Emplacement fixe de chaque décoration (au bord, loin du panier). */
const DECOR_AT: Record<string, [number, number]> = {
  balle: [0.45, 0.8],
  plante: [1.0, -0.35],
  lampe: [-1.1, 0.35],
  bocal: [1.0, 0.35],
  sapin: [0.45, -0.95],
  ballons: [-0.95, 0.75],
  ourson: [-0.45, 1.0],
  gateau: [0.85, 0.8],
  bougies: [1.15, -0.8],
  arc_en_ciel: [0, -1.9],
  ...MORE_DECOR_AT,
  ...EXTRA_DECOR_AT,
};

export const Decoration = memo(function Decoration({ id }: { id: string }) {
  const at = DECOR_AT[id];
  if (!at) return null;
  return (
    <group position={[at[0], 0, at[1]]}>
      <group scale={id === 'sapin' ? 1.5 : 1}>
        <DecorationModel id={id} />
      </group>
    </group>
  );
});

function DecorationModel({ id }: { id: string }) {
  switch (id) {
    case 'balle':
      return (
        <>
          <Ball color="#E9D84A" position={[0, 0.07, 0]} scale={0.07} />
          <Ring
            color="#FFFFFF"
            finish="matte"
            position={[0, 0.07, 0]}
            rotation={[0.4, 0, 0.3]}
            scale={[0.07, 0.07, 0.03]}
          />
        </>
      );
    case 'plante':
      return (
        <>
          <Cylinder color="#C96F4A" finish="matte" position={[0, 0.09, 0]} scale={[0.1, 0.18, 0.1]} />
          <Cylinder color="#5B3E2B" finish="matte" position={[0, 0.18, 0]} scale={[0.09, 0.01, 0.09]} />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <Ball
                key={i}
                color={i % 2 ? '#6E9E5E' : '#86B472'}
                finish="matte"
                position={[Math.cos(a) * 0.07, 0.32, Math.sin(a) * 0.07]}
                scale={[0.05, 0.16, 0.025]}
                rotation={[Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.5]}
              />
            );
          })}
        </>
      );
    case 'lampe':
      return (
        <>
          <Cylinder color="#4A3B33" finish="matte" position={[0, 0.01, 0]} scale={[0.1, 0.02, 0.1]} />
          <Cylinder color="#4A3B33" finish="matte" position={[0, 0.35, 0]} scale={[0.015, 0.7, 0.015]} />
          <Cone color="#F6E3B4" finish="matte" position={[0, 0.72, 0]} scale={[0.17, 0.18, 0.17]} />
          <Ball color="#FFF4C2" finish="gloss" position={[0, 0.65, 0]} scale={0.05} />
          <pointLight position={[0, 0.6, 0]} intensity={0.5} distance={1.8} color="#FFE2A8" />
        </>
      );
    case 'bocal':
      return (
        <>
          <Cylinder color="#8A7A70" finish="matte" position={[0, 0.05, 0]} scale={[0.1, 0.1, 0.1]} />
          <Ball color="#BFE3F2" finish="gloss" opacity={0.45} position={[0, 0.24, 0]} scale={0.14} />
          <Ball color="#7CC3E0" finish="gloss" opacity={0.6} position={[0, 0.21, 0]} scale={[0.12, 0.08, 0.12]} />
          <Ball color="#F08A3A" finish="gloss" position={[0.02, 0.23, 0]} scale={[0.035, 0.025, 0.02]} />
          <Cone
            color="#F08A3A"
            finish="gloss"
            position={[-0.03, 0.23, 0]}
            scale={[0.02, 0.03, 0.01]}
            rotation={[0, 0, Math.PI / 2]}
          />
        </>
      );
    case 'sapin':
      return (
        <>
          <Cylinder color="#6B4A2B" finish="matte" position={[0, 0.06, 0]} scale={[0.05, 0.12, 0.05]} />
          {[0, 1, 2].map((i) => (
            <Cone
              key={i}
              color={i % 2 ? '#3E7A4E' : '#4C8C5C'}
              finish="matte"
              position={[0, 0.25 + i * 0.2, 0]}
              scale={[0.3 - i * 0.08, 0.3, 0.3 - i * 0.08]}
            />
          ))}
          <Cone color="#F6CF4E" finish="gloss" position={[0, 0.85, 0]} scale={[0.05, 0.08, 0.05]} />
          {[
            [0.15, 0.25, 0.12, '#D33A3A'],
            [-0.12, 0.33, 0.15, '#F6CF4E'],
            [0.05, 0.48, -0.15, '#3F7FBF'],
            [-0.1, 0.55, 0.08, '#D33A3A'],
            [0.1, 0.65, 0.04, '#F6CF4E'],
          ].map(([x, y, z, color], i) => (
            <Ball
              key={i}
              color={color as string}
              finish="gloss"
              position={[x as number, y as number, z as number]}
              scale={0.03}
            />
          ))}
        </>
      );
    case 'ballons':
      return (
        <>
          {[
            ['#E2557A', -0.12, 1.05],
            ['#4F8FD9', 0.1, 1.15],
            ['#F6CF4E', 0.0, 0.95],
          ].map(([color, x, y], i) => (
            <group key={i}>
              <Ball
                color={color as string}
                finish="gloss"
                position={[x as number, y as number, 0]}
                scale={[0.13, 0.16, 0.13]}
              />
              <Cylinder
                color="#FFFFFF"
                finish="matte"
                position={[(x as number) / 2, (y as number) / 2 - 0.05, 0]}
                rotation={[0, 0, -(x as number)]}
                scale={[0.004, (y as number) - 0.1, 0.004]}
              />
            </group>
          ))}
          <Ball color="#B9875A" finish="matte" position={[0, 0.03, 0]} scale={[0.06, 0.03, 0.06]} />
        </>
      );
    case 'ourson':
      return (
        <group rotation={[0, 0.4, 0]}>
          <Ball color="#B9875A" position={[0, 0.16, 0]} scale={[0.15, 0.17, 0.13]} />
          <Ball color="#E9C38F" position={[0, 0.14, 0.09]} scale={[0.09, 0.1, 0.05]} />
          <Ball color="#B9875A" position={[0, 0.38, 0.02]} scale={0.12} />
          <Ball color="#E9C38F" position={[0, 0.35, 0.12]} scale={[0.05, 0.04, 0.03]} />
          <Ball color="#2B211C" finish="gloss" position={[0, 0.37, 0.15]} scale={0.015} />
          {[-1, 1].map((s) => (
            <group key={s}>
              <Ball color="#B9875A" position={[s * 0.09, 0.47, 0]} scale={0.045} />
              <Ball color="#2B211C" finish="gloss" position={[s * 0.045, 0.41, 0.11]} scale={0.014} />
              <Ball color="#B9875A" position={[s * 0.15, 0.2, 0.04]} scale={[0.05, 0.08, 0.05]} />
              <Ball color="#B9875A" position={[s * 0.08, 0.04, 0.08]} scale={[0.06, 0.05, 0.08]} />
            </group>
          ))}
          <Ball color="#E2557A" finish="matte" position={[0, 0.29, 0.1]} scale={[0.05, 0.025, 0.02]} />
        </group>
      );
    case 'gateau':
      return (
        <>
          <Cylinder color="#FFFFFF" finish="matte" position={[0, 0.01, 0]} scale={[0.2, 0.02, 0.2]} />
          <Cylinder color="#F4A7C0" finish="matte" position={[0, 0.09, 0]} scale={[0.16, 0.14, 0.16]} />
          <Cylinder color="#FBF1DE" finish="matte" position={[0, 0.17, 0]} scale={[0.165, 0.03, 0.165]} />
          <Cylinder color="#F4A7C0" finish="matte" position={[0, 0.23, 0]} scale={[0.11, 0.1, 0.11]} />
          <Ball color="#D33A3A" finish="gloss" position={[0, 0.3, 0]} scale={0.03} />
          {[-0.05, 0.05].map((x) => (
            <group key={x} position={[x, 0.3, 0.04]}>
              <Cylinder color="#9FD3E6" finish="matte" position={[0, 0.03, 0]} scale={[0.008, 0.06, 0.008]} />
              <Ball color="#FFC24A" finish="glow" position={[0, 0.075, 0]} scale={[0.01, 0.018, 0.01]} />
            </group>
          ))}
        </>
      );
    case 'bougies':
      return (
        <>
          {[
            [0, 0, 0.22],
            [0.09, 0.05, 0.15],
            [-0.08, 0.06, 0.12],
          ].map(([x, z, h], i) => (
            <group key={i} position={[x, 0, z]}>
              <Cylinder color="#FBF1DE" finish="matte" position={[0, h / 2, 0]} scale={[0.035, h, 0.035]} />
              <Ball color="#FFC24A" finish="glow" position={[0, h + 0.03, 0]} scale={[0.015, 0.03, 0.015]} />
            </group>
          ))}
          <pointLight position={[0, 0.35, 0]} intensity={0.35} distance={1.4} color="#FFC983" />
        </>
      );
    case 'arc_en_ciel':
      return (
        <>
          {['#E5675F', '#F0B04F', '#F6D97A', '#74C27E', '#4F8FD9', '#9B7AD9'].map((color, i) => (
            <mesh
              key={color}
              geometry={GEO.torus}
              material={mat(color, 0.9, 'glow')}
              scale={[1.3 - i * 0.1, 1.3 - i * 0.1, 0.4]}
            />
          ))}
          <Cloud at={[-1.2, 0.05, 0.1]} size={0.6} />
          <Cloud at={[1.2, 0.05, 0.1]} size={0.6} />
        </>
      );
    default:
      return id in EXTRA_DECOR_AT ? <ExtraDecorationModel id={id} /> : <MoreDecorationModel id={id} />;
  }
}
