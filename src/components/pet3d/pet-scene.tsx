import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import { useEffect, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';

import type { MoodTier, PetSpecies } from '@/lib/pet';
import { colors } from '@/theme';

import { CREATURES } from './creatures';
import { GEO, mat, PART } from './parts';

export type PetReaction = 'pat' | 'love' | 'eat' | 'refuse' | 'spin';

/**
 * Commandes partagées entre les gestes (couche React Native) et la scène 3D.
 * Objet mutable lu/écrit à chaque image : pas de re-rendu React pendant les gestes.
 */
export type PetControls = {
  /** Vrai tant qu'on le caresse du doigt. */
  caressing: boolean;
  /** Position horizontale du doigt par rapport à lui (−1 gauche … 1 droite) pendant la caresse. */
  caressX: number;
  /** Réaction ponctuelle à jouer à la prochaine image. */
  pending: PetReaction | null;
  /** Point du sol où l'appeler, en coordonnées normalisées de l'écran (−1…1). */
  callTo: { x: number; y: number } | null;
  /** Où il se trouve à l'écran (px dans la scène) : sert à placer ses bulles. */
  petScreen: { x: number; y: number; r: number };
  /**
   * Le doigt (px dans la scène) touche-t-il vraiment l'animal ? Rayon lancé sur ses formes 3D,
   * avec une petite tolérance. Fourni par la scène dès la première image.
   */
  hitTest: ((x: number, y: number) => boolean) | null;
};

export function createPetControls(): PetControls {
  return { caressing: false, caressX: 0, pending: null, callTo: null, petScreen: { x: 0, y: 0, r: 0 }, hitTest: null };
}

const REACTION_DURATION: Record<PetReaction, number> = { pat: 0.9, love: 1.6, eat: 1.5, refuse: 1.1, spin: 1.0 };

type Behavior = 'idle' | 'walk' | 'run' | 'look' | 'sit' | 'sniff' | 'sleep' | 'zoomies' | 'dance' | 'attend';
type CaressVariant = 'lean' | 'wiggle' | 'melt' | 'paw' | 'purr';
const CARESS_VARIANTS: CaressVariant[] = ['lean', 'wiggle', 'melt', 'paw', 'purr'];

/** Envies selon l'humeur (poids relatifs). */
const WISHES: Record<MoodTier['id'], Partial<Record<Behavior, number>>> = {
  anges: { walk: 28, zoomies: 14, dance: 12, look: 18, sit: 14, sniff: 6 },
  content: { walk: 35, look: 25, sit: 25, sniff: 15 },
  creux: { walk: 25, sniff: 35, sit: 25, look: 15 },
  affame: { sit: 50, sniff: 30, walk: 20 },
  malade: { sleep: 75, sit: 25 },
};
const WALK_SPEED: Record<MoodTier['id'], number> = { anges: 0.6, content: 0.45, creux: 0.4, affame: 0.25, malade: 0.15 };
/** Il reste sur son tapis. */
const ROAM_RADIUS = 0.75;

function pickWeighted<T extends string>(weights: Partial<Record<T, number>>): T {
  const entries = Object.entries(weights) as [T, number][];
  let roll = Math.random() * entries.reduce((sum, [, w]) => sum + w, 0);
  for (const [key, w] of entries) {
    roll -= w;
    if (roll <= 0) return key;
  }
  return entries[0][0];
}

function randomSpot(from: THREE.Vector3, out: THREE.Vector3) {
  for (let i = 0; i < 8; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) * ROAM_RADIUS;
    out.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    if (out.distanceTo(from) > 0.3) return out;
  }
  return out;
}

/** Interpolation d'angle par le plus court chemin. */
function lerpAngle(from: number, to: number, k: number) {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return from + diff * k;
}

export function PetScene(props: {
  species: PetSpecies;
  mood: MoodTier['id'];
  /** Rondeur 0–100 (friandises). */
  chubby: number;
  controlsRef: RefObject<PetControls>;
}) {
  return (
    <Canvas camera={{ position: [0, 1.35, 4.1], fov: 36 }} style={{ flex: 1 }}>
      <color attach="background" args={[colors.cream]} />
      <hemisphereLight args={['#FFF6E8', '#C9D8C2', 1.1]} />
      <directionalLight position={[2.5, 4, 3]} intensity={1.6} color="#FFF1DE" />
      <directionalLight position={[-3, 2, -2]} intensity={0.4} color="#DCE6D6" />
      <LookAt />
      {/* tapis */}
      <mesh geometry={GEO.disc} material={mat('#EFE2CC')} rotation={[-Math.PI / 2, 0, 0]} scale={1.25} />
      <AnimatedCreature {...props} />
    </Canvas>
  );
}

function LookAt() {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.lookAt(0, 0.72, 0);
  }, [camera]);
  return null;
}

function AnimatedCreature({ species, mood, chubby, controlsRef }: Parameters<typeof PetScene>[0]) {
  const mover = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const reaction = useRef<{ kind: PetReaction; start: number } | null>(null);
  const roundness = useRef(chubby / 100);
  const brain = useRef({
    behavior: 'idle' as Behavior,
    started: 0,
    until: 0,
    heading: 0.5,
    target: new THREE.Vector3(),
    speed: 0.45,
    phase: 0,
    caressVariant: 'lean' as CaressVariant,
    variantUntil: 0,
    caressStart: -1,
  });
  const [tools] = useState(() => ({
    vec: new THREE.Vector3(),
    ndc: new THREE.Vector2(),
    ray: new THREE.Raycaster(),
    ground: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    hitNdc: new THREE.Vector2(),
    hitRay: new THREE.Raycaster(),
  }));
  // Taille de la scène et caméra, lues par le test de contact appelé depuis les gestes.
  const viewRef = useRef({ width: 1, height: 1, camera: null as THREE.Camera | null });

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const c = controlsRef.current;
    const b = brain.current;
    const m = mover.current;
    const w = body.current;
    if (!m || !w) return;
    const { camera, size } = state;
    const part = (name: string) => w.getObjectByName(name);

    // Test de contact précis (utilisé par les gestes, hors de la boucle d'images).
    viewRef.current.width = size.width;
    viewRef.current.height = size.height;
    viewRef.current.camera = camera;
    if (!c.hitTest) {
      const TOLERANCE_PX = 10;
      const offsets = [[0, 0], [TOLERANCE_PX, 0], [-TOLERANCE_PX, 0], [0, TOLERANCE_PX], [0, -TOLERANCE_PX]];
      c.hitTest = (x, y) => {
        const view = viewRef.current;
        const target = body.current;
        if (!view.camera || !target) return false;
        const cam = view.camera;
        return offsets.some(([ox, oy]) => {
          tools.hitNdc.set(((x + ox) / view.width) * 2 - 1, -((y + oy) / view.height) * 2 + 1);
          tools.hitRay.setFromCamera(tools.hitNdc, cam);
          return tools.hitRay.intersectObject(target, true).length > 0;
        });
      };
    }

    // --- Ordres venus des gestes ---------------------------------------------------------
    if (c.pending) {
      reaction.current = { kind: c.pending, start: t };
      c.pending = null;
      b.behavior = 'attend';
      b.until = t + 2.5;
    }
    if (c.callTo) {
      tools.ndc.set(c.callTo.x, c.callTo.y);
      tools.ray.setFromCamera(tools.ndc, camera);
      if (tools.ray.ray.intersectPlane(tools.ground, tools.vec)) {
        if (tools.vec.length() > ROAM_RADIUS) tools.vec.setLength(ROAM_RADIUS);
        b.target.copy(tools.vec);
        b.behavior = 'run';
        b.speed = 0.9;
        b.started = t;
        b.until = t + 6;
      }
      c.callTo = null;
    }

    // Caresses : une variante d'animation, qui change régulièrement.
    if (c.caressing && b.caressStart < 0) {
      b.caressStart = t;
      b.caressVariant = CARESS_VARIANTS[Math.floor(Math.random() * CARESS_VARIANTS.length)];
      b.variantUntil = t + 1.8;
    } else if (c.caressing && t > b.variantUntil) {
      const others = CARESS_VARIANTS.filter((v) => v !== b.caressVariant);
      b.caressVariant = others[Math.floor(Math.random() * others.length)];
      b.variantUntil = t + 1.8;
    } else if (!c.caressing && b.caressStart >= 0) {
      // Après une longue caresse, parfois une pirouette ou un tour de joie.
      if (t - b.caressStart > 2 && mood !== 'malade' && Math.random() < 0.6) {
        if (Math.random() < 0.5) reaction.current = { kind: 'spin', start: t };
        else {
          b.behavior = 'zoomies';
          b.started = t;
          b.until = t + 2.6;
        }
      }
      b.caressStart = -1;
    }

    // --- Ce qu'il a envie de faire --------------------------------------------------------
    const busy = c.caressing || reaction.current !== null;
    if (!busy && t > b.until) {
      const next = pickWeighted(WISHES[mood]);
      b.behavior = next;
      b.started = t;
      b.speed = WALK_SPEED[mood];
      if (next === 'walk') {
        randomSpot(m.position, b.target);
        b.until = t + 7;
      } else if (next === 'zoomies') b.until = t + 2.6;
      else if (next === 'dance') b.until = t + 2.2;
      else if (next === 'sleep') b.until = t + 6 + Math.random() * 5;
      else if (next === 'sniff') b.until = t + 2 + Math.random() * 1.5;
      else b.until = t + 2.5 + Math.random() * 3;
    }

    // --- Déplacement -----------------------------------------------------------------------
    let moving = false;
    let stride = 0;
    let desiredHeading = b.heading;
    const faceCamera = busy || b.behavior === 'attend';
    if (faceCamera) {
      desiredHeading = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z);
    } else if (b.behavior === 'walk' || b.behavior === 'run' || b.behavior === 'zoomies') {
      if (b.behavior === 'zoomies') {
        const a = (t - b.started) * 2.6;
        b.target.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55);
      }
      const speed = b.behavior === 'zoomies' ? 1.5 : b.speed;
      const dx = b.target.x - m.position.x;
      const dz = b.target.z - m.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.04) {
        desiredHeading = Math.atan2(dx, dz);
        let turn = Math.abs(lerpAngle(0, desiredHeading - b.heading, 1));
        if (turn > Math.PI) turn = Math.PI * 2 - turn;
        // Il se tourne d'abord, puis avance.
        if (turn < 0.9) {
          const step = Math.min(dist, speed * delta);
          m.position.x += (dx / dist) * step;
          m.position.z += (dz / dist) * step;
          moving = true;
          stride = speed;
        }
      } else if (b.behavior !== 'zoomies') {
        b.behavior = 'look';
        b.until = t + 1.5 + Math.random() * 2;
      }
    }
    b.heading = lerpAngle(b.heading, desiredHeading, Math.min(1, delta * (b.behavior === 'zoomies' ? 10 : 6)));
    m.rotation.y = b.heading;

    // Où il est à l'écran (pour savoir si on le touche), rayon selon la distance.
    tools.vec.set(m.position.x, 0.7, m.position.z).project(camera);
    const depth = camera.position.distanceTo(m.position);
    c.petScreen = {
      x: ((tools.vec.x + 1) / 2) * size.width,
      y: ((1 - tools.vec.y) / 2) * size.height,
      r: size.width * 0.2 * (4.1 / depth),
    };

    // --- Animation du corps ---------------------------------------------------------------
    const root = part(PART.root);
    const head = part(PART.head);
    const tail = part(PART.tail);
    const earLeft = part(PART.earLeft);
    const earRight = part(PART.earRight);
    const eyes = part(PART.eyes);
    const legs = [PART.legFrontLeft, PART.legFrontRight, PART.legBackLeft, PART.legBackRight].map(part);
    const [fl, fr, bl, br] = legs;

    const sick = mood === 'malade';
    const joyful = mood === 'anges';
    const pace = sick ? 0.45 : mood === 'affame' ? 0.75 : joyful ? 1.3 : 1;

    // Rondeur : le ventre s'arrondit (transition douce).
    roundness.current += (chubby / 100 - roundness.current) * Math.min(1, delta * 3);
    const rd = roundness.current;
    part(PART.tummy)?.scale.set(1 + 0.55 * rd, 1 + 0.2 * rd, 1 + 0.45 * rd);

    // Base : respiration, tête, queue, oreilles, clignement, pattes au repos.
    const breath = Math.sin(t * 2.2 * pace);
    root?.scale.set(1 + breath * 0.012, 1 + breath * 0.028, 1 + breath * 0.012);
    root?.position.set(0, 0, 0);
    root?.rotation.set(0, 0, 0);
    w.position.y = 0;
    w.rotation.y = 0;
    if (head) head.rotation.set(Math.sin(t * 0.6) * 0.05, 0, Math.sin(t * 0.8 * pace) * 0.06);
    if (tail) tail.rotation.set(0, Math.sin(t * 3.2 * pace) * (sick ? 0.05 : joyful ? 0.5 : 0.35), 0);
    const flick = t % 5.3 < 0.25 ? Math.sin(((t % 5.3) / 0.25) * Math.PI) * 0.25 : 0;
    earLeft?.rotation.set(0, 0, flick);
    earRight?.rotation.set(0, 0, -flick * 0.6);
    eyes?.scale.set(1, t % 3.8 < 0.12 ? 0.12 : 1, 1);
    legs.forEach((leg) => leg?.rotation.set(0, 0, 0));

    // Marche / course : pattes en diagonale, petit rebond.
    if (moving) {
      b.phase += delta * (6 + stride * 10);
      const swing = Math.sin(b.phase) * Math.min(0.7, 0.35 + stride * 0.3);
      if (fl) fl.rotation.x = swing;
      if (br) br.rotation.x = swing;
      if (fr) fr.rotation.x = -swing;
      if (bl) bl.rotation.x = -swing;
      if (root) root.position.y = Math.abs(Math.sin(b.phase)) * (0.02 + stride * 0.02);
      if (tail) tail.rotation.y = Math.sin(t * 10) * 0.4;
    }

    // Postures selon ce qu'il fait.
    if (!busy) {
      switch (b.behavior) {
        case 'sit':
          if (root) {
            root.rotation.x = -0.28;
            root.position.y = -0.03;
          }
          if (bl) bl.rotation.x = -1.2;
          if (br) br.rotation.x = -1.2;
          if (fl) fl.rotation.x = 0.25;
          if (fr) fr.rotation.x = 0.25;
          if (head) head.rotation.x = -0.05;
          break;
        case 'sniff':
          if (root) root.rotation.x = 0.12;
          if (head) {
            head.rotation.x = 0.45 + Math.sin(t * 14) * 0.05;
            head.rotation.y = Math.sin(t * 1.5) * 0.3;
          }
          break;
        case 'look':
          if (head) head.rotation.y = Math.sin((t - b.started) * 1.1) * 0.65;
          break;
        case 'sleep':
          if (root) {
            root.position.y = -0.13;
            root.scale.y *= 0.92;
          }
          if (fl) fl.rotation.x = 1.3;
          if (fr) fr.rotation.x = 1.3;
          if (bl) bl.rotation.x = -1.3;
          if (br) br.rotation.x = -1.3;
          if (head) head.rotation.x = 0.35;
          eyes?.scale.set(1, 0.1, 1);
          if (tail) tail.rotation.y = 0.6;
          break;
        case 'dance': {
          const e = t - b.started;
          if (root) {
            root.rotation.z = Math.sin(e * 9) * 0.18;
            root.position.y = Math.abs(Math.sin(e * 9)) * 0.06;
          }
          eyes?.scale.set(1, 0.25, 1);
          break;
        }
        case 'attend':
          if (head) head.rotation.x = -0.1;
          break;
        default:
          break;
      }
      if (sick && b.behavior !== 'sleep') {
        if (head) head.rotation.x = 0.32;
        eyes?.scale.set(1, 0.45, 1);
      } else if (mood === 'affame' && !moving && b.behavior !== 'sniff' && head) {
        head.rotation.x += 0.18;
      }
    }

    // Caresses : plusieurs animations qui se succèdent.
    if (c.caressing && !reaction.current) {
      const e = t - b.caressStart;
      eyes?.scale.set(1, 0.12, 1);
      switch (b.caressVariant) {
        case 'lean': // se penche vers la main
          if (head) {
            head.rotation.z = -c.caressX * 0.3 + Math.sin(t * 2) * 0.04;
            head.rotation.x = -0.1;
          }
          if (root) root.rotation.z = -c.caressX * 0.08;
          if (tail) tail.rotation.y = Math.sin(t * 9) * 0.45;
          break;
        case 'wiggle': // se trémousse
          if (root) root.rotation.z = Math.sin(e * 14) * 0.12;
          if (tail) tail.rotation.y = Math.sin(t * 16) * 0.6;
          eyes?.scale.set(1, 0.25, 1);
          break;
        case 'melt': // fond de plaisir
          if (root) {
            root.scale.y *= 0.9;
            root.position.y = -0.05;
          }
          if (head) head.rotation.x = 0.2;
          earLeft?.rotation.set(0, 0, 0.5);
          earRight?.rotation.set(0, 0, -0.5);
          if (bl) bl.rotation.x = -0.4;
          if (br) br.rotation.x = -0.4;
          break;
        case 'paw': // lève la patte
          if (fl) fl.rotation.x = -1.1 + Math.sin(t * 6) * 0.2;
          if (head) head.rotation.z = 0.15;
          eyes?.scale.set(1, 0.25, 1);
          if (tail) tail.rotation.y = Math.sin(t * 8) * 0.35;
          break;
        case 'purr': // ronronne (petit frisson)
          if (root) {
            root.rotation.z = Math.sin(t * 45) * 0.015;
            root.position.y = Math.sin(t * 45) * 0.004;
          }
          if (head) head.rotation.x = -0.05;
          if (tail) tail.rotation.y = Math.sin(t * 2) * 0.25;
          break;
      }
    }

    // Réactions ponctuelles : tape, câlin, friandise, refus, pirouette.
    const rx = reaction.current;
    if (rx) {
      const e = t - rx.start;
      const duration = REACTION_DURATION[rx.kind];
      if (e > duration) {
        reaction.current = null;
      } else {
        const fade = 1 - e / duration;
        switch (rx.kind) {
          case 'spin': {
            // pirouette à 360° en sautant
            const p = e / duration;
            w.rotation.y = p * Math.PI * 2;
            w.position.y = Math.sin(p * Math.PI) * 0.35;
            eyes?.scale.set(1, 0.25, 1);
            fl?.rotation.set(-0.6, 0, 0);
            fr?.rotation.set(-0.6, 0, 0);
            break;
          }
          case 'refuse':
            if (head) {
              head.rotation.y = Math.sin(e * 16) * 0.35 * fade;
              head.rotation.x = 0.1;
            }
            eyes?.scale.set(1, 0.6, 1);
            break;
          case 'pat': {
            if (root) root.position.y = Math.abs(Math.sin((e * Math.PI) / 0.45)) * 0.13 * fade;
            eyes?.scale.set(1, 0.25, 1);
            const wiggle = Math.sin(e * 28) * 0.25 * fade;
            earLeft?.rotation.set(0, 0, wiggle);
            earRight?.rotation.set(0, 0, -wiggle);
            if (tail) tail.rotation.y = Math.sin(e * 18) * 0.6;
            break;
          }
          case 'love':
            if (head) {
              head.rotation.z = Math.sin(e * 5) * 0.25 * fade;
              head.rotation.x = -0.15 * fade;
            }
            eyes?.scale.set(1, 0.12, 1);
            root?.scale.set(1 + 0.06 * fade, 1 - 0.04 * fade, 1 + 0.06 * fade);
            if (tail) tail.rotation.y = Math.sin(e * 12) * 0.5;
            break;
          case 'eat':
            if (e < 1.1) {
              if (head) head.rotation.x = 0.1 + Math.abs(Math.sin((e * Math.PI) / 0.28)) * 0.32;
              eyes?.scale.set(1, 0.3, 1);
            } else if (root) {
              root.position.y = Math.sin(((e - 1.1) / 0.4) * Math.PI) * 0.18;
            }
            break;
        }
      }
    }
  });

  const Creature = CREATURES[species];
  return (
    <group ref={mover}>
      {/* ombre douce qui le suit */}
      <mesh
        geometry={GEO.disc}
        material={mat('#C9B79C', 0.45)}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.002, 0]}
        scale={0.5}
      />
      <group ref={body}>
        <Creature />
      </group>
    </group>
  );
}
