import type { ReactNode } from 'react';
import * as THREE from 'three';

// Géométries et matériaux partagés : créés une fois, réutilisés par tous les animaux.
export const GEO = {
  sphere: new THREE.SphereGeometry(1, 40, 28),
  cone: new THREE.ConeGeometry(1, 1, 24),
  capsule: new THREE.CapsuleGeometry(1, 1, 16, 32),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 16),
  disc: new THREE.CircleGeometry(1, 40),
  /** Boîte de 1 × 1 × 1 (murs, mer, parquet) : `scale` = dimensions. */
  box: new THREE.BoxGeometry(1, 1, 1),
  /** Anneau (rayon 1, épaisseur 0.14) : colliers, montures, bords de panier. */
  torus: new THREE.TorusGeometry(1, 0.14, 14, 40),
};

/**
 * Rendu d'une surface :
 * - fur : pelage (mat, avec un léger reflet velouté sur les bords) ;
 * - gloss : yeux, truffe humide (brillant) ;
 * - matte : décor (tapis, panier…) ;
 * - glow : lumineux, sans ombre (étoiles, lune, lucioles, soleil).
 */
export type Finish = 'fur' | 'gloss' | 'matte' | 'glow';

const materials = new Map<string, THREE.Material>();
/** Matériau par couleur / opacité / rendu (mis en cache). */
export function mat(color: string, opacity = 1, finish: Finish = 'matte'): THREE.Material {
  const key = `${color}-${opacity}-${finish}`;
  let m = materials.get(key);
  if (!m) {
    const transparent = opacity < 1;
    if (finish === 'glow') {
      m = new THREE.MeshBasicMaterial({ color, transparent, opacity, fog: false });
    } else if (finish === 'fur') {
      m = new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.92,
        metalness: 0,
        sheen: 0.9,
        sheenRoughness: 0.55,
        sheenColor: new THREE.Color(color).lerp(new THREE.Color('#FFFFFF'), 0.55),
        transparent,
        opacity,
      });
    } else if (finish === 'gloss') {
      m = new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.18,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        transparent,
        opacity,
      });
    } else {
      m = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.85,
        metalness: 0,
        transparent,
        opacity,
      });
    }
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
  /** Par défaut : pelage. */
  finish?: Finish;
};

function Part({
  geometry,
  color,
  position,
  scale = 1,
  rotation,
  opacity,
  finish = 'fur',
}: PartProps & {
  geometry: THREE.BufferGeometry;
}) {
  return (
    <mesh
      geometry={geometry}
      material={mat(color, opacity, finish)}
      position={position}
      scale={scale}
      rotation={rotation}
    />
  );
}

export function Ball(props: PartProps) {
  return <Part geometry={GEO.sphere} {...props} />;
}

export function Cone(props: PartProps) {
  return <Part geometry={GEO.cone} {...props} />;
}

export function Capsule(props: PartProps) {
  return <Part geometry={GEO.capsule} {...props} />;
}

export function Cylinder(props: PartProps) {
  return <Part geometry={GEO.cylinder} {...props} />;
}

export function Ring(props: PartProps) {
  return <Part geometry={GEO.torus} {...props} />;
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

/** Hauteur de la hanche (pattes de longueur 1) : la scène s'en sert pour le coucher. */
const HIP = 0.46;
/** Taille de la tête : les détails de chaque espèce sont dessinés pour une tête de rayon ~0.5, puis réduits. */
const HEAD_K = 0.56;

export type EyeStyle = {
  /** Couleur de l'iris. */
  iris?: string;
  /** Pupille fendue (chat, renard) ou ronde. */
  pupil?: 'slit' | 'round';
  spread?: number;
  height?: number;
  depth?: number;
  size?: number;
  /** Couleur de la paupière (= pelage de la tête). */
  lid?: string;
  /** Joues roses (null = pas de joues). */
  blush?: string | null;
};

/**
 * Deux yeux « vrais » : iris coloré brillant, pupille (ronde ou fendue) et reflet.
 */
/** Réglages des yeux par défaut (les lunettes s'y alignent). */
export const EYE_DEFAULTS = { spread: 0.2, height: 0.06, depth: 0.41, size: 0.085 };

export function Face({
  iris = '#6B4A2B',
  pupil = 'round',
  spread = EYE_DEFAULTS.spread,
  height = EYE_DEFAULTS.height,
  depth = EYE_DEFAULTS.depth,
  size = EYE_DEFAULTS.size,
  blush = '#F29BAE',
}: EyeStyle) {
  return (
    <>
      <group name={PART.eyes} position={[0, height, depth]}>
        {[-1, 1].map((side) => (
          // yeux légèrement tournés vers l'extérieur, comme sur un vrai museau
          <group key={side} position={[side * spread, 0, 0]} rotation={[0, side * 0.32, side * -0.12]}>
            <Ball color={iris} finish="gloss" scale={[size, size * 0.92, size * 0.62]} />
            <Ball
              color="#120C0A"
              finish="gloss"
              position={[0, 0, size * 0.42]}
              scale={pupil === 'slit' ? [size * 0.22, size * 0.78, size * 0.25] : [size * 0.5, size * 0.5, size * 0.25]}
            />
            {/* deux reflets : un grand, un petit — regard pétillant */}
            <Ball color="#FFFFFF" finish="glow" position={[size * 0.3, size * 0.32, size * 0.55]} scale={size * 0.2} />
            <Ball
              color="#FFFFFF"
              finish="glow"
              position={[-size * 0.25, -size * 0.28, size * 0.55]}
              scale={size * 0.09}
            />
          </group>
        ))}
      </group>
      {/* joues roses, sous les yeux (hors du groupe des yeux pour ne pas cligner avec eux) */}
      {blush
        ? [-1, 1].map((side) => (
            <Ball
              key={side}
              color={blush}
              finish="matte"
              opacity={0.45}
              position={[side * (spread + size * 0.6), height - size * 1.7, depth - size * 0.5]}
              scale={[size * 0.85, size * 0.5, size * 0.3]}
            />
          ))
        : null}
    </>
  );
}

/**
 * Silhouette commune : corps allongé (poitrail, dos, arrière-train), cou, tête au bout,
 * 4 pattes avec cuisses et coussinets. Chaque espèce fournit oreilles, museau, queue et détails.
 * Les éléments de tête sont dessinés pour une tête de rayon ~0.5 (réduite ensuite).
 */
export type Torso = {
  /** Largeur (1 = chat). */
  width?: number;
  /** Hauteur du tronc. */
  height?: number;
  /** Hauteur du cou (0 = la tête prolonge le dos, comme l'axolotl). */
  neck?: number;
  /** Arrière-train plus fort (lapin). */
  rump?: number;
};

// Colonne du tronc, de la croupe à la tête : [z, y (au-dessus de 0.5), rayon x, rayon y].
// Le cou commence vers z = 0.3 (sa hauteur est multipliée par `neck`).
const SPINE: [number, number, number, number][] = [
  [-0.57, 0.04, 0.02, 0.02],
  [-0.54, 0.04, 0.13, 0.13],
  [-0.46, 0.04, 0.21, 0.21],
  [-0.3, 0.04, 0.235, 0.23],
  [-0.05, 0.0, 0.215, 0.205],
  [0.2, 0.03, 0.225, 0.24],
  [0.34, 0.12, 0.18, 0.2],
  [0.45, 0.26, 0.14, 0.15],
  [0.51, 0.36, 0.12, 0.12],
  [0.54, 0.4, 0.02, 0.02],
];

const torsoCache = new Map<string, THREE.BufferGeometry>();
/**
 * Tronc + cou d'un seul tenant (tube à rayon variable le long de la colonne) :
 * pas de jointures entre les formes. Couleurs par sommet : dos `body`, dessous et plastron `belly`.
 */
function torsoGeometry(body: string, belly: string, t: Required<Torso>): THREE.BufferGeometry {
  const key = JSON.stringify([body, belly, t]);
  const cached = torsoCache.get(key);
  if (cached) return cached;

  const neckFrom = 0.3;
  const pts = SPINE.map(([z, y, rx, ry]) => {
    const neckY = z > neckFrom ? y * t.neck : y;
    const rump = z < -0.1 ? 1 + (t.rump - 1) * Math.min(1, (-0.1 - z) / 0.25) : 1;
    return {
      c: new THREE.Vector3(0, 0.5 + neckY, z),
      r: new THREE.Vector3(rx * t.width * rump, ry * t.height * rump, 0),
    };
  });
  const center = new THREE.CatmullRomCurve3(pts.map((p) => p.c));
  const radius = new THREE.CatmullRomCurve3(pts.map((p) => p.r));
  const RINGS = 56;
  const SEG = 36;
  const positions: number[] = [];
  const indices: number[] = [];
  const side = new THREE.Vector3(1, 0, 0);
  const up = new THREE.Vector3();
  for (let i = 0; i <= RINGS; i++) {
    const u = i / RINGS;
    const c = center.getPoint(u);
    const r = radius.getPoint(u);
    up.crossVectors(center.getTangent(u), side).normalize().negate();
    for (let j = 0; j <= SEG; j++) {
      const a = (j / SEG) * Math.PI * 2;
      positions.push(c.x + side.x * Math.cos(a) * r.x, c.y + up.y * Math.sin(a) * r.y, c.z + up.z * Math.sin(a) * r.y);
    }
  }
  for (let i = 0; i < RINGS; i++) {
    for (let j = 0; j < SEG; j++) {
      const a = i * (SEG + 1) + j;
      const b = a + SEG + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();

  // dessous et plastron plus clairs, avec un fondu doux
  const top = new THREE.Color(body);
  const low = new THREE.Color(belly);
  const normals = g.getAttribute('normal');
  const pos = g.getAttribute('position');
  const colors: number[] = [];
  const mix = new THREE.Color();
  for (let v = 0; v < pos.count; v++) {
    const ny = normals.getY(v);
    const nz = normals.getZ(v);
    const z = pos.getZ(v);
    const under = THREE.MathUtils.smoothstep(-ny, 0.15, 0.6);
    const chest =
      THREE.MathUtils.smoothstep(z, 0.18, 0.32) * THREE.MathUtils.smoothstep(nz, 0.2, 0.7) * (ny < 0.55 ? 1 : 0);
    mix.copy(top).lerp(low, Math.min(1, under + chest));
    colors.push(mix.r, mix.g, mix.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  torsoCache.set(key, g);
  return g;
}

/** Pelage à couleurs par sommet (tronc), reflet teinté comme le reste du pelage. */
function furVertexColors(body: string): THREE.Material {
  const key = `${body}-torso`;
  let m = materials.get(key);
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0,
      sheen: 0.9,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(body).lerp(new THREE.Color('#FFFFFF'), 0.55),
    });
    materials.set(key, m);
  }
  return m;
}

/** Taille d'ensemble de l'animal dans la scène. */
const SIZE = 1.2;

export function Quadruped(props: {
  body: string;
  belly: string;
  legs?: string;
  paws?: string;
  headScale?: V3;
  /** Proportions du tronc et du cou. */
  torso?: Torso;
  /** Longueur des pattes (1 = chat ; < 1 = bas sur pattes). */
  legLength?: number;
  /** Tête un peu plus grosse (lapin, axolotl). */
  headSize?: number;
  ears?: { left: ReactNode; right: ReactNode };
  snout?: ReactNode;
  tail?: ReactNode;
  headExtras?: ReactNode;
  bodyExtras?: ReactNode;
  eyes?: EyeStyle;
  /** Accessoires : `head` dans le repère de la tête (rayon ~0.5), `neck` centré sur le cou. */
  wear?: { head?: ReactNode; neck?: ReactNode; back?: ReactNode };
}) {
  const { body, belly } = props;
  const legs = props.legs ?? body;
  const paws = props.paws ?? legs;
  const len = props.legLength ?? 1;
  const hip = HIP * len;
  // tout le haut du corps suit la hauteur des pattes
  const lift = hip - HIP;
  const k = HEAD_K * (props.headSize ?? 1);
  const torso: Required<Torso> = { width: 1, height: 1, neck: 1, rump: 1, ...props.torso };
  // la tête est au bout du cou
  const headY = 0.5 + lift + 0.38 * torso.neck;
  // collier : à mi-cou, perpendiculaire au cou
  const neckTilt = Math.atan2(0.14 * torso.neck, 0.11);
  return (
    // userData.lie : de combien descendre pour qu'il soit couché (pattes repliées)
    <group scale={SIZE}>
      <group name={PART.root} userData={{ lie: hip - 0.2 }}>
        {/* tronc et cou d'un seul tenant */}
        <mesh geometry={torsoGeometry(body, belly, torso)} material={furVertexColors(body)} position={[0, lift, 0]} />
        {props.bodyExtras ? <group position={[0, 0.5 + lift, -0.02]}>{props.bodyExtras}</group> : null}
        {/* ventre : caché dans le tronc, il ressort quand la scène l'arrondit (rondeur) */}
        <group name={PART.tummy} position={[0, 0.47 + lift, -0.06]}>
          <Ball color={body} scale={[0.2 * torso.width, 0.18 * torso.height, 0.3]} />
          <Ball color={belly} position={[0, -0.04, 0]} scale={[0.17 * torso.width, 0.16 * torso.height, 0.28]} />
        </group>
        {/* pattes : articulées à la hanche pour marcher, s'asseoir, lever la patte */}
        {(
          [
            [PART.legFrontLeft, -0.13, 0.27, false],
            [PART.legFrontRight, 0.13, 0.27, false],
            [PART.legBackLeft, -0.14, -0.3, true],
            [PART.legBackRight, 0.14, -0.3, true],
          ] as const
        ).map(([name, x, z, back]) => (
          <group key={name} name={name} position={[x, hip, z]}>
            <group scale={[1, len, 1]}>
              {/* cuisse (arrière) ou épaule (avant), en partie dans le tronc */}
              {back ? (
                <Ball color={body} position={[0, -0.02, -0.02]} scale={[0.095, 0.17, 0.14]} />
              ) : (
                <Capsule color={body} position={[0, -0.06, 0]} scale={[0.072, 0.07, 0.075]} />
              )}
              <Capsule color={legs} position={[0, -0.255, 0]} scale={[0.056, 0.11, 0.056]} />
            </group>
            {/* patte : coussinet posé au sol, un peu vers l'avant */}
            <Ball color={paws} position={[0, -hip + 0.04, 0.03]} scale={[0.07, 0.045, 0.09]} />
          </group>
        ))}
        {props.wear?.neck ? (
          <group
            position={[0, 0.5 + lift + 0.17 * torso.neck, 0.39]}
            rotation={[-neckTilt, 0, 0]}
            scale={[torso.width, torso.height, 1]}>
            {props.wear.neck}
          </group>
        ) : null}
        {props.wear?.back ? (
          // sur le dos : origine au-dessus du milieu du dos
          <group position={[0, 0.5 + lift + 0.22 * torso.height, -0.02]} scale={[torso.width, torso.height, 1]}>
            {props.wear.back}
          </group>
        ) : null}
        {/* queue */}
        <group name={PART.tail} position={[0, 0.58 + lift, -0.5]}>
          {props.tail}
        </group>
        {/* tête, au bout du cou */}
        <group name={PART.head} position={[0, headY, 0.52]}>
          <group scale={k}>
            <Ball color={body} scale={props.headScale ?? [0.5, 0.44, 0.46]} />
            <group name={PART.earLeft} position={[-0.27, 0.3, -0.04]}>
              {props.ears?.left}
            </group>
            <group name={PART.earRight} position={[0.27, 0.3, -0.04]}>
              {props.ears?.right}
            </group>
            {props.snout}
            {props.headExtras}
            <Face lid={body} {...props.eyes} />
            {props.wear?.head}
          </group>
        </group>
      </group>
    </group>
  );
}
