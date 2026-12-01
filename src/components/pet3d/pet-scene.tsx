import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import { memo, useEffect, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';

import type { EmotionId, Mess, MessKind, MoodTier, PetSpecies } from '@/lib/pet';
import type { PetLook } from '@/lib/pet-look';
import { traitsOf, withTraits } from '@/lib/traits';
import { DEFAULT_OUTFIT, type Outfit } from '@/lib/progress';

import { CREATURES } from './creatures';
import { Ball, GEO, mat, PART } from './parts';
import { Backdrop, BedModel, Decoration, placeLook, PlaceLights } from './place';

export type PetReaction = 'pat' | 'love' | 'eat' | 'refuse' | 'spin' | 'yawn';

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
  /** `quick` : un seul rayon (pendant une caresse déjà commencée). */
  hitTest: ((x: number, y: number, quick?: boolean) => boolean) | null;
  /** Où sont les traces à l'écran (px), pour les nettoyer avec le sac ou le balai. */
  messScreens: { id: string; kind: MessKind; x: number; y: number }[];
};

export function createPetControls(): PetControls {
  return {
    caressing: false,
    caressX: 0,
    pending: null,
    callTo: null,
    petScreen: { x: 0, y: 0, r: 0 },
    hitTest: null,
    messScreens: [],
  };
}

const REACTION_DURATION: Record<PetReaction, number> = {
  pat: 0.9,
  love: 1.6,
  eat: 1.5,
  refuse: 1.1,
  spin: 1.0,
  yawn: 1.6,
};

type Behavior =
  | 'idle'
  | 'walk'
  | 'run'
  | 'look'
  | 'sit'
  | 'sniff'
  | 'sleep'
  | 'zoomies'
  | 'dance'
  | 'attend'
  | 'approach'
  | 'sulk'
  | 'gotobed'
  | 'nap'
  | 'yawn'
  | 'squat'
  /** Le geste propre à son espèce (toilette, binky, se dresser…). */
  | 'special';
type CaressVariant = 'lean' | 'wiggle' | 'melt' | 'paw' | 'purr' | 'stretch';
const CARESS_VARIANTS: CaressVariant[] = ['lean', 'wiggle', 'melt', 'paw', 'purr', 'stretch'];

/** Envies selon l'humeur (poids relatifs). */
const WISHES: Record<MoodTier['id'], Partial<Record<Behavior, number>>> = {
  anges: { walk: 28, zoomies: 14, dance: 12, look: 18, sit: 14, sniff: 6 },
  content: { walk: 35, look: 25, sit: 25, sniff: 15 },
  creux: { walk: 25, sniff: 35, sit: 25, look: 15 },
  affame: { sit: 50, sniff: 30, walk: 20 },
  malade: { sleep: 75, sit: 25 },
};
/** Envies selon l'émotion du moment (prioritaires sur l'humeur, sauf maladie). */
const EMOTION_WISHES: Partial<Record<EmotionId, Partial<Record<Behavior, number>>>> = {
  endormi: { sleep: 65, sit: 20, look: 15 },
  gene: { look: 30, sit: 30, walk: 40 },
  calin: { approach: 55, attend: 20, sit: 25 },
  joueur: { walk: 35, zoomies: 18, dance: 17, look: 15, sit: 15 },
  curieux: { sniff: 35, look: 35, walk: 30 },
  paresseux: { sit: 45, sleep: 25, look: 20, walk: 10 },
  triste: { sit: 50, look: 20, walk: 20, sleep: 10 },
  colere: { sulk: 60, walk: 25, sit: 15 },
  fatigue: { yawn: 25, sit: 35, look: 25, walk: 15 },
};
/** Durée du geste propre à chaque espèce (s). */
const SPECIAL_DURATION: Record<PetSpecies, number> = {
  chat: 3.2,
  chien: 2.6,
  lapin: 1.6,
  renard: 1.8,
  panda_roux: 2.8,
  axolotl: 3,
  panda: 3.4,
  koala: 3.6,
  ours: 2.8,
  hamster: 2.2,
  cochon: 3,
  mouton: 1.8,
  herisson: 3.2,
  tigre: 2.6,
  souris: 2.4,
  dino: 2.8,
};

type Rig = {
  root?: THREE.Object3D;
  head?: THREE.Object3D;
  tail?: THREE.Object3D;
  earLeft?: THREE.Object3D;
  earRight?: THREE.Object3D;
  eyes?: THREE.Object3D;
  legs: (THREE.Object3D | undefined)[];
  knees: (THREE.Object3D | undefined)[];
  ankles: (THREE.Object3D | undefined)[];
  rest: (obj: THREE.Object3D | undefined) => number;
  lie: number;
};

/** Montée / descente douce d'un geste qui dure `d` secondes (0 → 1 → 0). */
function envelope(e: number, d: number, edge = 0.35) {
  return Math.min(1, e / edge, (d - e) / edge);
}

/** Le geste propre à chaque espèce, à l'instant `e` du geste. */
function specialMove(species: PetSpecies, e: number, t: number, r: Rig) {
  const { root, head, tail, eyes, legs, knees, ankles, rest } = r;
  const [fl, fr, bl, br] = legs;
  const [kfl, , kbl, kbr] = knees;
  const [afl, , abl, abr] = ankles;
  const k = Math.max(0, envelope(e, SPECIAL_DURATION[species]));
  switch (species) {
    case 'chat': {
      // Toilette : assis, il lève une patte avant jusqu'à sa bouche et se lèche.
      sitDown(k, r.lie, root, legs, head, knees, ankles);
      if (fl) fl.rotation.x = rest(fl) - 1.5 * k;
      if (kfl) kfl.rotation.x = rest(kfl) + 1.9 * k;
      if (afl) afl.rotation.x = rest(afl) + 0.6 * k;
      if (head) {
        head.rotation.x = 0.45 * k + Math.sin(t * 9) * 0.1 * k;
        head.rotation.y = -0.35 * k;
      }
      eyes?.scale.set(1, 1 - 0.75 * k, 1);
      if (tail) tail.rotation.y = Math.sin(t * 1.5) * 0.3;
      break;
    }
    case 'chien': {
      // Il se gratte l'oreille avec une patte arrière, très vite.
      sitDown(k * 0.8, r.lie, root, legs, head, knees, ankles);
      if (br) br.rotation.x = rest(br) - 1.3 * k + Math.sin(t * 22) * 0.25 * k;
      if (kbr) kbr.rotation.x = rest(kbr) + 0.4 * k;
      if (head) {
        head.rotation.z = 0.45 * k;
        head.rotation.y = 0.3 * k;
      }
      eyes?.scale.set(1, 1 - 0.7 * k, 1);
      if (tail) tail.rotation.y = Math.sin(t * 12) * 0.4;
      break;
    }
    case 'lapin': {
      // Binky : un bond de joie avec une torsion en l'air.
      const u = e / SPECIAL_DURATION.lapin;
      const hop = Math.max(0, Math.sin(u * Math.PI));
      if (root) {
        root.position.y = hop * 0.32;
        root.rotation.y = Math.sin(u * Math.PI * 2) * 0.7;
        root.rotation.z = Math.sin(u * Math.PI * 2) * 0.25;
      }
      for (const leg of [bl, br]) if (leg) leg.rotation.x = rest(leg) + hop * 0.8;
      for (const an of [abl, abr]) if (an) an.rotation.x = rest(an) + hop * 0.4;
      break;
    }
    case 'renard': {
      // Mulotage : il s'accroupit, bondit en arc, et retombe museau le premier.
      const crouch = e < 0.6 ? Math.min(1, e / 0.5) : 0;
      const air = e >= 0.6 && e < 1.4 ? Math.sin(((e - 0.6) / 0.8) * Math.PI) : 0;
      const dive = e >= 0.6 ? Math.min(1, (e - 0.6) / 0.8) * (1 - Math.max(0, Math.min(1, (e - 1.4) / 0.4))) : 0;
      if (root) {
        root.position.y = air * 0.45 - crouch * 0.06;
        root.rotation.x = crouch * 0.12 - air * 0.3 + dive * 0.55;
      }
      for (const kn of [kbl, kbr]) if (kn) kn.rotation.x = rest(kn) + crouch * 0.6;
      for (const leg of [fl, fr]) if (leg) leg.rotation.x = rest(leg) - air * 0.9;
      if (head) head.rotation.x = dive * 0.5;
      if (tail) tail.rotation.x = -air * 0.5;
      break;
    }
    case 'panda_roux': {
      // Il se dresse sur ses pattes arrière, bras écartés (pour paraître grand !).
      if (root) {
        root.rotation.x = -1.05 * k;
        root.position.y = 0.09 * k;
        root.position.z = -0.12 * k;
      }
      for (const leg of [bl, br]) if (leg) leg.rotation.x = rest(leg) + 1.0 * k;
      for (const kn of [kbl, kbr]) if (kn) kn.rotation.x = rest(kn) - 0.6 * k;
      if (fl) fl.rotation.set(rest(fl) + 0.2 * k, 0, -0.9 * k);
      if (fr) fr.rotation.set(rest(fr) + 0.2 * k, 0, 0.9 * k);
      if (head) head.rotation.x = 0.85 * k;
      if (tail) tail.rotation.x = 0.6 * k;
      break;
    }
    case 'axolotl': {
      // Il « nage » sur place : il flotte et ondule de tout le corps.
      if (root) {
        root.position.y = (0.06 + Math.sin(t * 2.2) * 0.03) * k;
        root.rotation.y = Math.sin(t * 5) * 0.22 * k;
      }
      if (tail) tail.rotation.y = -Math.sin(t * 5 - 0.8) * 0.9 * k;
      for (const leg of legs) if (leg) leg.rotation.x = rest(leg) + 0.9 * k;
      break;
    }
    case 'panda': {
      // Assis, il mâchouille son bambou en se balançant doucement.
      sitDown(k, r.lie, root, legs, head, knees, ankles);
      if (root) root.rotation.z = Math.sin(t * 2.2) * 0.12 * k;
      for (const [leg, kn] of [
        [fl, kfl],
        [fr, knees[1]],
      ] as const) {
        if (leg) leg.rotation.x = rest(leg) - 1.3 * k;
        if (kn) kn.rotation.x = rest(kn) + 1.6 * k;
      }
      if (head) head.rotation.x = 0.25 * k + Math.sin(t * 8) * 0.06 * k;
      break;
    }
    case 'koala': {
      // Il pique du nez : assis, la tête tombe doucement, les yeux se ferment.
      sitDown(k, r.lie, root, legs, head, knees, ankles);
      const nod = Math.max(0, Math.sin(t * 0.9));
      if (head) head.rotation.x = (0.35 + 0.35 * nod) * k;
      eyes?.scale.set(1, 1 - 0.9 * k, 1);
      break;
    }
    case 'ours': {
      // Il se dresse sur ses pattes arrière et fait coucou d'une patte.
      if (root) {
        root.rotation.x = -1.0 * k;
        root.position.y = 0.08 * k;
        root.position.z = -0.12 * k;
      }
      for (const leg of [bl, br]) if (leg) leg.rotation.x = rest(leg) + 1.0 * k;
      for (const kn of [kbl, kbr]) if (kn) kn.rotation.x = rest(kn) - 0.6 * k;
      if (fl) fl.rotation.x = rest(fl) + 0.3 * k;
      if (fr) fr.rotation.set(rest(fr) - 0.4 * k, 0, (1.2 + Math.sin(t * 10) * 0.35) * k);
      if (head) head.rotation.x = 0.8 * k;
      break;
    }
    case 'hamster':
    case 'souris': {
      // Debout sur ses pattes arrière, il se frotte le museau à deux mains.
      if (root) {
        root.rotation.x = -0.95 * k;
        root.position.y = 0.05 * k;
        root.position.z = -0.1 * k;
      }
      for (const leg of [bl, br]) if (leg) leg.rotation.x = rest(leg) + 0.9 * k;
      const rub = Math.sin(t * 14) * 0.25;
      if (fl) fl.rotation.x = rest(fl) - (0.9 + rub) * k;
      if (fr) fr.rotation.x = rest(fr) - (0.9 - rub) * k;
      for (const kn of [kfl, knees[1]]) if (kn) kn.rotation.x = rest(kn) + 1.4 * k;
      if (head) head.rotation.x = (0.85 + Math.sin(t * 14) * 0.05) * k;
      eyes?.scale.set(1, 1 - 0.6 * k, 1);
      break;
    }
    case 'cochon': {
      // Il se laisse tomber sur le flanc, tout content, et pédale des pattes.
      if (root) {
        root.rotation.z = 1.35 * k;
        root.position.y = -0.12 * k;
      }
      for (const [i, leg] of legs.entries()) if (leg) leg.rotation.x = rest(leg) + Math.sin(t * 8 + i * 1.6) * 0.45 * k;
      if (tail) tail.rotation.z = t * 6 * k;
      eyes?.scale.set(1, 1 - 0.7 * k, 1);
      break;
    }
    case 'mouton': {
      // Saut de cabri : deux bonds tout raides, les quatre pattes en même temps.
      const u = e / SPECIAL_DURATION.mouton;
      const hop = Math.abs(Math.sin(u * Math.PI * 2));
      if (root) {
        root.position.y = hop * 0.22;
        root.rotation.z = Math.sin(u * Math.PI * 2) * 0.15;
      }
      for (const kn of knees) if (kn) kn.rotation.x = rest(kn) * (1 - hop);
      if (tail) tail.rotation.y = Math.sin(t * 20) * 0.5;
      break;
    }
    case 'herisson': {
      // Il se roule en boule : tête rentrée, pattes cachées, puis se déroule.
      sitDown(k, r.lie, root, legs, head, knees, ankles);
      if (root) {
        root.rotation.x = 0.35 * k;
        root.position.y = -0.8 * r.lie * k;
      }
      for (const leg of legs) if (leg) leg.rotation.x = rest(leg) + 1.2 * k;
      if (head) head.rotation.x = 1.1 * k;
      eyes?.scale.set(1, 1 - 0.95 * k, 1);
      break;
    }
    case 'dino': {
      // Rawr ! Il se cabre, tête en l'air, et tape des pattes avant en remuant la queue.
      if (root) root.rotation.x = -0.28 * k;
      if (head) {
        head.rotation.x = -0.55 * k + Math.sin(t * 30) * 0.04 * k;
        head.rotation.y = Math.sin(t * 3) * 0.2 * k;
      }
      if (fl) fl.rotation.x = rest(fl) - Math.max(0, Math.sin(t * 6)) * 0.7 * k;
      if (fr) fr.rotation.x = rest(fr) - Math.max(0, -Math.sin(t * 6)) * 0.7 * k;
      if (tail) tail.rotation.y = Math.sin(t * 7) * 0.45 * k;
      break;
    }
    case 'tigre': {
      // À l'affût : avant baissé, il remue l'arrière-train… puis bondit.
      const pounce = e > 1.8 ? Math.sin(((e - 1.8) / 0.8) * Math.PI) : 0;
      const crouch = e < 1.8 ? k : 0;
      if (root) {
        root.rotation.x = 0.22 * crouch - 0.25 * pounce;
        root.rotation.z = Math.sin(t * 14) * 0.06 * crouch;
        root.position.y = -0.06 * crouch + pounce * 0.3;
      }
      for (const [leg, kn] of [
        [fl, kfl],
        [fr, knees[1]],
      ] as const) {
        if (leg) leg.rotation.x = rest(leg) + 0.5 * crouch - 0.8 * pounce;
        if (kn) kn.rotation.x = rest(kn) - 0.8 * crouch;
      }
      if (head) head.rotation.x = -0.25 * crouch;
      if (tail) tail.rotation.y = Math.sin(t * 9) * 0.5 * crouch;
      break;
    }
  }
}

/** Démarche de chaque espèce (cadence des pas, amplitude, rebond, queue). */
const GAITS: Record<
  PetSpecies,
  {
    kind: 'walk' | 'trot' | 'hop' | 'waddle' | 'wiggle';
    cadence: number;
    swing: number;
    bounce: number;
    tailWag: number;
    tailAmp: number;
    tailLift: number;
    idleWag: number;
  }
> = {
  // chat : pas souples, presque sans rebond, queue haute qui ondule lentement
  chat: {
    kind: 'walk',
    cadence: 6,
    swing: 0.4,
    bounce: 0.008,
    tailWag: 2.2,
    tailAmp: 0.25,
    tailLift: -0.15,
    idleWag: 1.4,
  },
  // renard : trot léger, queue à l'horizontale
  renard: {
    kind: 'trot',
    cadence: 8,
    swing: 0.5,
    bounce: 0.02,
    tailWag: 4,
    tailAmp: 0.15,
    tailLift: 0.15,
    idleWag: 1.8,
  },
  // lapin : sauts
  lapin: { kind: 'hop', cadence: 7, swing: 0, bounce: 0, tailWag: 0, tailAmp: 0, tailLift: 0, idleWag: 0 },
  // panda roux : petits pas lents en se dandinant
  panda_roux: {
    kind: 'waddle',
    cadence: 4.5,
    swing: 0.3,
    bounce: 0.012,
    tailWag: 2,
    tailAmp: 0.3,
    tailLift: 0.05,
    idleWag: 1.2,
  },
  // chien : trot joyeux, queue qui remue tout le temps
  chien: {
    kind: 'trot',
    cadence: 8,
    swing: 0.55,
    bounce: 0.03,
    tailWag: 14,
    tailAmp: 0.55,
    tailLift: -0.1,
    idleWag: 10,
  },
  // axolotl : il ondule
  axolotl: { kind: 'wiggle', cadence: 5, swing: 0.5, bounce: 0.004, tailWag: 0, tailAmp: 0.6, tailLift: 0, idleWag: 0 },
  // panda, koala, ours : pas lourds et lents, en se dandinant
  panda: { kind: 'waddle', cadence: 3.6, swing: 0.32, bounce: 0.012, tailWag: 0, tailAmp: 0, tailLift: 0, idleWag: 0 },
  koala: { kind: 'waddle', cadence: 3.2, swing: 0.3, bounce: 0.01, tailWag: 0, tailAmp: 0, tailLift: 0, idleWag: 0 },
  ours: { kind: 'waddle', cadence: 4, swing: 0.38, bounce: 0.015, tailWag: 0, tailAmp: 0, tailLift: 0, idleWag: 0 },
  // hamster et souris : trottinent très vite à petits pas
  hamster: { kind: 'trot', cadence: 14, swing: 0.45, bounce: 0.01, tailWag: 0, tailAmp: 0, tailLift: 0, idleWag: 0 },
  souris: {
    kind: 'trot',
    cadence: 13,
    swing: 0.5,
    bounce: 0.008,
    tailWag: 3,
    tailAmp: 0.3,
    tailLift: 0,
    idleWag: 1.2,
  },
  // cochon : petit trot sautillant, queue qui frétille
  cochon: { kind: 'trot', cadence: 7, swing: 0.4, bounce: 0.02, tailWag: 9, tailAmp: 0.3, tailLift: 0, idleWag: 4 },
  // mouton : trot léger
  mouton: { kind: 'trot', cadence: 7, swing: 0.45, bounce: 0.022, tailWag: 10, tailAmp: 0.35, tailLift: 0, idleWag: 3 },
  // hérisson : trottine au ras du sol
  herisson: { kind: 'walk', cadence: 11, swing: 0.4, bounce: 0.004, tailWag: 0, tailAmp: 0, tailLift: 0, idleWag: 0 },
  // dinosaure : pas lourds en se dandinant, longue queue qui balance
  dino: {
    kind: 'waddle',
    cadence: 4.2,
    swing: 0.35,
    bounce: 0.015,
    tailWag: 2,
    tailAmp: 0.35,
    tailLift: 0.1,
    idleWag: 1,
  },
  // tigre : grands pas souples comme un chat, queue basse qui balance
  tigre: {
    kind: 'walk',
    cadence: 5.5,
    swing: 0.45,
    bounce: 0.01,
    tailWag: 1.8,
    tailAmp: 0.3,
    tailLift: 0.25,
    idleWag: 1.2,
  },
};

/** Son panier, au fond du tapis. */
const BED_X = -0.5;
const BED_Z = -0.42;
const BED = new THREE.Vector3(BED_X, 0, BED_Z);
/** Devant la porte du château : il y passe avant d'entrer. */
const CASTLE_GATE = new THREE.Vector3(BED_X, 0, BED_Z + 0.85);
const BED_HEIGHT = 0.07;
const WALK_SPEED: Record<MoodTier['id'], number> = {
  anges: 0.6,
  content: 0.45,
  creux: 0.4,
  affame: 0.25,
  malade: 0.15,
};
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

/** Le château (lit royal) : on ne se promène pas à travers ses murs. */
const CASTLE = { minX: BED_X - 0.8, maxX: BED_X + 0.8, minZ: BED_Z - 0.7, maxZ: BED_Z + 0.75 };
function inCastle(p: THREE.Vector3) {
  return p.x > CASTLE.minX && p.x < CASTLE.maxX && p.z > CASTLE.minZ && p.z < CASTLE.maxZ;
}

function randomSpot(from: THREE.Vector3, out: THREE.Vector3, castle = false) {
  for (let i = 0; i < 12; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) * ROAM_RADIUS;
    out.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    if (castle && inCastle(out)) continue;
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
  emotion: EmotionId;
  /** Rondeur 0–100 (friandises). */
  chubby: number;
  /** Traces à nettoyer. */
  messes: Mess[];
  /** C'est le moment de faire caca / pipi. */
  needs: { caca: boolean; pipi: boolean };
  /** Appelé quand il a fini de faire ses besoins, avec l'endroit. */
  onRelieve: (kind: MessKind, x: number, z: number) => void;
  /** Il fait la sieste (partagé) : il va dans son panier et y dort. */
  sleeping: boolean;
  /** Tenue (boutique) et décor de son coin. */
  outfit?: Outfit;
  /** Ses couleurs (personnalisation). */
  look?: PetLook;
  /** Son caractère : change ce qu'il fait le plus souvent et sa vitesse. */
  traits?: string[];
  controlsRef: RefObject<PetControls>;
}) {
  const outfit = props.outfit ?? DEFAULT_OUTFIT;
  return (
    <Canvas camera={{ position: [0, 1.35, 4.1], fov: 36 }} style={{ flex: 1 }}>
      <color attach="background" args={[placeLook(outfit.lieu).horizon]} />
      <PlaceLights id={outfit.lieu} />
      <LookAt />
      {/* sol du lieu, panier, décorations */}
      <Backdrop id={outfit.lieu} />
      <group position={[BED.x, 0, BED.z]}>
        <BedModel id={outfit.panier} />
      </group>
      {outfit.deco.map((id) => (
        <Decoration key={id} id={id} />
      ))}
      {props.messes.map((m) =>
        m.kind === 'caca' ? (
          <Poop key={m.id} x={Number(m.x)} z={Number(m.z)} />
        ) : (
          <Puddle key={m.id} x={Number(m.x)} z={Number(m.z)} />
        ),
      )}
      <AnimatedCreature {...props} />
    </Canvas>
  );
}

/** Petit caca tout rond (trois boules qui tournent). */
export function Poop({ x, z }: { x: number; z: number }) {
  const brown = '#7A4B2A';
  return (
    <group position={[x, 0, z]} scale={0.9}>
      <Ball finish="matte" color={brown} position={[0, 0.05, 0]} scale={[0.11, 0.06, 0.11]} />
      <Ball finish="matte" color={brown} position={[0.01, 0.11, 0]} scale={[0.08, 0.05, 0.08]} />
      <Ball finish="matte" color={brown} position={[0, 0.16, 0.01]} scale={[0.05, 0.04, 0.05]} />
      <Ball finish="matte" color="#8E5A35" position={[0.005, 0.2, 0.01]} scale={[0.02, 0.03, 0.02]} />
    </group>
  );
}

/** Flaque de pipi (deux disques jaunes translucides). */
export function Puddle({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.004, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh geometry={GEO.disc} material={mat('#E6B820', 0.8)} scale={[0.24, 0.16, 1]} />
      <mesh geometry={GEO.disc} material={mat('#E6B820', 0.8)} position={[0.13, 0.07, 0.001]} scale={0.11} />
    </group>
  );
}

/**
 * Assis (k = 1) ou accroupi (k < 1) : le tronc bascule autour des hanches arrière, l'arrière-train
 * se pose au sol, les pattes avant restent droites et les pattes arrière se replient vers l'avant.
 * `lie` = hauteur dont il faut descendre pour être couché (dépend de la longueur des pattes).
 */
function sitDown(
  k: number,
  lie: number,
  root: THREE.Object3D | undefined,
  legs: (THREE.Object3D | undefined)[],
  head: THREE.Object3D | undefined,
  knees: (THREE.Object3D | undefined)[] = [],
  ankles: (THREE.Object3D | undefined)[] = [],
) {
  // les animaux bas sur pattes (axolotl) ne s'assoient presque pas
  const depth = k * Math.min(1, lie / 0.26);
  const tilt = 0.55 * depth;
  const [fl, fr, bl, br] = legs;
  if (root) {
    root.rotation.x = -tilt;
    root.position.y = 0.3 * Math.sin(tilt) - 0.8 * lie * depth;
    root.position.z = -0.3 + 0.3 * Math.cos(tilt);
  }
  if (fl) fl.rotation.x = tilt;
  if (fr) fr.rotation.x = tilt;
  if (bl) bl.rotation.x = -1.0 * depth;
  if (br) br.rotation.x = -1.0 * depth;
  // assis : cuisse vers l'avant, jarret posé au sol vers l'arrière, pied à plat
  const [, , kbl, kbr] = knees;
  const [, , abl, abr] = ankles;
  if (kbl) kbl.rotation.x = 2.0 * depth;
  if (kbr) kbr.rotation.x = 2.0 * depth;
  if (abl) abl.rotation.x = -0.85 * depth;
  if (abr) abr.rotation.x = -0.85 * depth;
  if (head) head.rotation.x = 0.3 * depth;
}

function LookAt() {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.lookAt(0, 0.72, 0);
  }, [camera]);
  return null;
}

function AnimatedCreature({
  species,
  mood,
  emotion,
  chubby,
  messes,
  needs,
  onRelieve,
  sleeping,
  outfit,
  look,
  traits,
  controlsRef,
}: Parameters<typeof PetScene>[0]) {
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
    /** Début du geste de caresse en cours. */
    variantStart: 0,
    variantUntil: 0,
    caressStart: -1,
    /** Besoin en cours (accroupi) et ceux déjà faits tant que la base ne l'a pas noté. */
    squatKind: null as MessKind | null,
    /** En route vers la porte du château avant d'entrer. */
    viaGate: false,
    relieved: { caca: false, pipi: false } as Record<MessKind, boolean>,
  });
  // dernière pose affichée de chaque partie (pour lisser les mouvements)
  const [smooth] = useState(
    () => new Map<THREE.Object3D, { px: number; rx: number; ry: number; rz: number; py: number; pz: number }>(),
  );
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
    // lit royal = château à murs : on passe par la porte et on ne traverse pas les murs
    const castle = outfit?.panier === 'royal';
    if (!m || !w) return;
    const { camera, size } = state;
    const part = (name: string) => w.getObjectByName(name);

    // Test de contact précis (utilisé par les gestes, hors de la boucle d'images).
    viewRef.current.width = size.width;
    viewRef.current.height = size.height;
    viewRef.current.camera = camera;
    if (!c.hitTest) {
      const TOLERANCE_PX = 10;
      const offsets = [
        [0, 0],
        [TOLERANCE_PX, 0],
        [-TOLERANCE_PX, 0],
        [0, TOLERANCE_PX],
        [0, -TOLERANCE_PX],
      ];
      c.hitTest = (x, y, quick) => {
        const view = viewRef.current;
        // on vise seulement sa zone de toucher (2 formes simples), pas les centaines de formes du modèle
        const target = body.current?.getObjectByName(PART.hitbox) ?? body.current;
        if (!view.camera || !target) return false;
        const cam = view.camera;
        return (quick ? offsets.slice(0, 1) : offsets).some(([ox, oy]) => {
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
      // Endormi dans son panier, il y reste (sauf réveil, géré plus bas).
      if (b.behavior !== 'nap') {
        b.behavior = 'attend';
        b.until = t + 2.5;
      }
    }

    // Sieste partagée : il va dans son panier, s'y couche ; réveillé, il bâille et repart.
    // Château : il passe d'abord devant la porte, puis entre.
    if (sleeping && b.behavior !== 'nap' && b.behavior !== 'gotobed' && !c.caressing && !reaction.current) {
      b.behavior = 'gotobed';
      b.viaGate = castle && !inCastle(m.position);
      b.target.copy(b.viaGate ? CASTLE_GATE : BED);
      b.speed = 0.3;
      b.until = t + 20;
    } else if (!sleeping && (b.behavior === 'nap' || b.behavior === 'gotobed')) {
      reaction.current = { kind: 'yawn', start: t };
      b.behavior = 'look';
      b.until = t + 2;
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
      b.variantStart = t;
      b.variantUntil = t + 2.4;
    } else if (c.caressing && t > b.variantUntil) {
      const others = CARESS_VARIANTS.filter((v) => v !== b.caressVariant);
      b.caressVariant = others[Math.floor(Math.random() * others.length)];
      b.variantStart = t;
      b.variantUntil = t + 2.2 + Math.random();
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
    // Besoins satisfaits côté base : on peut de nouveau en avoir.
    if (!needs.caca) b.relieved.caca = false;
    if (!needs.pipi) b.relieved.pipi = false;
    if (b.behavior === 'squat' && t > b.until && b.squatKind) {
      // Fini : la trace apparaît juste derrière lui.
      const back = 0.28;
      const x = m.position.x - Math.sin(b.heading) * back;
      const z = m.position.z - Math.cos(b.heading) * back;
      b.relieved[b.squatKind] = true;
      onRelieve(b.squatKind, Math.round(x * 1000) / 1000, Math.round(z * 1000) / 1000);
      b.squatKind = null;
      b.behavior = 'walk';
      randomSpot(m.position, b.target, castle);
      b.until = t + 5;
    }
    if (!busy && !sleeping && t > b.until) {
      const wantsPoop = needs.caca && !b.relieved.caca;
      const wantsPee = needs.pipi && !b.relieved.pipi;
      const character = traitsOf(traits);
      const base = mood === 'malade' ? WISHES.malade : withTraits(EMOTION_WISHES[emotion] ?? WISHES[mood], character);
      // de temps en temps, son geste à lui (pas quand il est malade ou endormi)
      const wishes = mood === 'malade' || emotion === 'endormi' ? base : { ...base, special: 9 };
      const next: Behavior = (wantsPoop || wantsPee) && Math.random() < 0.5 ? 'squat' : pickWeighted(wishes);
      b.behavior = next;
      b.started = t;
      b.speed = WALK_SPEED[mood] * character.reduce((f, trait) => f * trait.speed, 1);
      if (next === 'yawn') {
        reaction.current = { kind: 'yawn', start: t };
        b.until = t + 2;
      } else if (next === 'squat') {
        b.squatKind = wantsPoop ? 'caca' : 'pipi';
        b.until = t + 2.4;
      } else if (next === 'special') {
        b.until = t + SPECIAL_DURATION[species];
      } else if (next === 'approach') {
        // Il vient vers toi (devant, près de la caméra).
        b.target.set((Math.random() - 0.5) * 0.3, 0, 0.55);
        b.until = t + 6;
      } else if (next === 'walk') {
        randomSpot(m.position, b.target, castle);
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
    const napping = b.behavior === 'nap';
    const faceCamera = (busy || b.behavior === 'attend') && !napping;
    if (faceCamera) {
      desiredHeading = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z);
    } else if (b.behavior === 'sulk') {
      // Il boude : dos tourné.
      desiredHeading = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z) + Math.PI;
    } else if (
      b.behavior === 'walk' ||
      b.behavior === 'run' ||
      b.behavior === 'zoomies' ||
      b.behavior === 'approach' ||
      b.behavior === 'gotobed'
    ) {
      if (b.behavior === 'zoomies') {
        const a = (t - b.started) * 2.6;
        b.target.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55);
      }
      const speed =
        b.behavior === 'zoomies' ? 1.5 : emotion === 'triste' || emotion === 'fatigue' ? b.speed * 0.65 : b.speed;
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
      } else if (b.behavior === 'gotobed' && b.viaGate) {
        // Devant la porte du château : il entre.
        b.viaGate = false;
        b.target.copy(BED);
      } else if (b.behavior === 'gotobed') {
        // Arrivé au panier : il se couche, tourné vers le centre.
        b.behavior = 'nap';
        b.until = Infinity;
        b.heading = Math.atan2(-m.position.x, -m.position.z);
      } else if (b.behavior === 'approach') {
        // Arrivé devant toi : il te regarde en attendant un câlin.
        b.behavior = 'attend';
        b.until = t + 3;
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

    // Traces à l'écran (pour le sac et le balai).
    c.messScreens = messes.map((mess) => {
      tools.vec.set(Number(mess.x), 0.05, Number(mess.z)).project(camera);
      return {
        id: mess.id,
        kind: mess.kind,
        x: ((tools.vec.x + 1) / 2) * size.width,
        y: ((1 - tools.vec.y) / 2) * size.height,
      };
    });

    // --- Animation du corps ---------------------------------------------------------------
    const root = part(PART.root);
    const head = part(PART.head);
    const tail = part(PART.tail);
    const earLeft = part(PART.earLeft);
    const earRight = part(PART.earRight);
    const eyes = part(PART.eyes);
    const legs = [PART.legFrontLeft, PART.legFrontRight, PART.legBackLeft, PART.legBackRight].map(part);
    const [fl, fr, bl, br] = legs;
    const knees = [PART.kneeFrontLeft, PART.kneeFrontRight, PART.kneeBackLeft, PART.kneeBackRight].map(part);
    const [kfl, kfr, kbl, kbr] = knees;
    const ankles = [PART.ankleFrontLeft, PART.ankleFrontRight, PART.ankleBackLeft, PART.ankleBackRight].map(part);
    const [afl, afr, abl, abr] = ankles;
    const rest = (obj: THREE.Object3D | undefined) => (obj?.userData.rest as number | undefined) ?? 0;
    // de combien descendre pour qu'il soit couché (fixé par le modèle selon ses pattes)
    const lie: number = root?.userData.lie ?? 0.13;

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
    // articulations à leur angle de repos (pattes naturellement coudées)
    for (const joint of [...legs, ...knees, ...ankles]) joint?.rotation.set(rest(joint), 0, 0);

    // Marche / course : chaque espèce a sa démarche.
    if (moving) {
      const gait = GAITS[species];
      b.phase += delta * (gait.cadence + stride * gait.cadence * 1.4);
      const p = b.phase;
      if (gait.kind === 'hop') {
        // Lapin : il sautille, pattes avant ensemble puis pattes arrière ensemble.
        const air = Math.max(0, Math.sin(p));
        const reach = Math.sin(p) * 0.55;
        if (fl) fl.rotation.x = rest(fl) - reach;
        if (fr) fr.rotation.x = rest(fr) - reach;
        if (bl) bl.rotation.x = rest(bl) + reach * 0.9;
        if (br) br.rotation.x = rest(br) + reach * 0.9;
        // à l'atterrissage, les grandes pattes arrière se replient (genou et jarret)
        const fold = Math.max(0, -Math.sin(p)) * 0.7;
        for (const kn of [kbl, kbr]) if (kn) kn.rotation.x = rest(kn) + fold;
        for (const an of [abl, abr]) if (an) an.rotation.x = rest(an) - fold;
        for (const kn of [kfl, kfr]) if (kn) kn.rotation.x = rest(kn) + air * 0.5;
        if (root) {
          root.position.y = air * (0.1 + stride * 0.06);
          root.rotation.x = -Math.cos(p) * 0.14;
        }
        if (tail) tail.rotation.x = -air * 0.4;
      } else {
        // Chaque patte : balancier à la hanche + genou qui plie quand la patte revient vers l'avant
        // (pied levé), tendu quand elle pousse au sol. Diagonales ensemble (avant gauche + arrière droite).
        const amp = Math.min(0.65, gait.swing + stride * 0.25);
        const lift = 0.5 + stride * 0.35;
        const step = (
          hipPart: THREE.Object3D | undefined,
          kneePart: THREE.Object3D | undefined,
          anklePart: THREE.Object3D | undefined,
          phase: number,
          back: boolean,
        ) => {
          if (hipPart) hipPart.rotation.x = rest(hipPart) + Math.sin(phase) * amp;
          // cos < 0 : la patte revient vers l'avant, en l'air → elle se replie (le pied se lève)
          const swing = Math.max(0, -Math.cos(phase));
          // en appui, la patte s'étire un peu en poussant vers l'arrière
          const push = Math.max(0, Math.cos(phase)) * 0.12;
          if (back) {
            if (kneePart) kneePart.rotation.x = rest(kneePart) + swing * lift * 0.8 - push;
            if (anklePart) anklePart.rotation.x = rest(anklePart) - swing * lift * 0.9 + push;
          } else {
            if (kneePart) kneePart.rotation.x = rest(kneePart) + swing * lift * 1.1;
            if (anklePart) anklePart.rotation.x = rest(anklePart) + swing * lift * 0.6 - push;
          }
        };
        step(fl, kfl, afl, p, false);
        step(br, kbr, abr, p + 0.25, true);
        step(fr, kfr, afr, p + Math.PI, false);
        step(bl, kbl, abl, p + Math.PI + 0.25, true);
        if (root) {
          // petit rebond à chaque appui, et les épaules qui roulent un peu
          root.position.y = Math.abs(Math.sin(p)) * gait.bounce * (1 + stride);
          root.rotation.z += Math.sin(p) * 0.025;
          root.rotation.x += Math.sin(p * 2) * 0.012;
        }
        // la tête compense le mouvement du corps (regard stable, comme un vrai animal)
        if (head) head.rotation.x += Math.sin(p * 2 + 0.6) * 0.025;
        if (gait.kind === 'waddle' && root) {
          // Panda roux : il se dandine, tête basse, à petits pas.
          root.rotation.z = Math.sin(p) * 0.07;
          if (head) head.rotation.x += 0.18;
        }
        if (gait.kind === 'wiggle' && root) {
          // Axolotl : tout le corps ondule, la queue balaie.
          root.rotation.y = Math.sin(p) * 0.16;
          if (tail) tail.rotation.y = -Math.sin(p - 0.8) * 0.7;
        } else if (tail) {
          tail.rotation.y = Math.sin(t * gait.tailWag) * gait.tailAmp;
          tail.rotation.x = gait.tailLift;
        }
      }
    } else if (b.behavior === 'idle' || b.behavior === 'look' || b.behavior === 'attend') {
      // Au repos : le chien remue la queue, le chat la balance doucement, l'axolotl ondule à peine.
      const gait = GAITS[species];
      if (tail && gait.idleWag > 0) tail.rotation.y = Math.sin(t * gait.idleWag) * gait.tailAmp * 0.8;
      if (species === 'axolotl' && root) root.rotation.y = Math.sin(t * 1.2) * 0.04;
    }

    // Postures selon ce qu'il fait (couché dans son panier, il le reste même caressé).
    if (!busy || napping) {
      switch (b.behavior) {
        case 'sit':
          sitDown(1, lie, root, legs, head, knees, ankles);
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
            root.position.y = -lie;
            root.scale.y *= 0.92;
          }
          if (fl) fl.rotation.x = 1.3;
          if (fr) fr.rotation.x = 1.3;
          if (bl) bl.rotation.x = -1.3;
          if (br) br.rotation.x = -1.3;
          // couché en sphinx : avant-bras posés vers l'avant, pattes arrière repliées sous lui
          if (kfl) kfl.rotation.x = -2.2;
          if (kfr) kfr.rotation.x = -2.2;
          if (afl) afl.rotation.x = 0.9;
          if (afr) afr.rotation.x = 0.9;
          if (kbl) kbl.rotation.x = 2.3;
          if (kbr) kbr.rotation.x = 2.3;
          if (abl) abl.rotation.x = -1.0;
          if (abr) abr.rotation.x = -1.0;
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
        case 'nap':
          // Couché en boule dans son panier, yeux fermés, respiration lente.
          if (root) {
            root.position.y = BED_HEIGHT - lie;
            root.scale.y *= 0.92;
          }
          if (fl) fl.rotation.x = 1.3;
          if (fr) fr.rotation.x = 1.3;
          if (bl) bl.rotation.x = -1.3;
          if (br) br.rotation.x = -1.3;
          // couché en sphinx : avant-bras posés vers l'avant, pattes arrière repliées sous lui
          if (kfl) kfl.rotation.x = -2.2;
          if (kfr) kfr.rotation.x = -2.2;
          if (afl) afl.rotation.x = 0.9;
          if (afr) afr.rotation.x = 0.9;
          if (kbl) kbl.rotation.x = 2.3;
          if (kbr) kbr.rotation.x = 2.3;
          if (abl) abl.rotation.x = -1.0;
          if (abr) abr.rotation.x = -1.0;
          if (head) head.rotation.set(0.35, 0, 0.25 + Math.sin(t * 0.6) * 0.03);
          eyes?.scale.set(1, 0.1, 1);
          if (tail) tail.rotation.y = 0.7;
          earLeft?.rotation.set(0, 0, 0.3);
          earRight?.rotation.set(0, 0, -0.3);
          break;
        case 'sulk':
          if (root) root.rotation.x = -0.15;
          if (bl) bl.rotation.x = -0.9;
          if (br) br.rotation.x = -0.9;
          if (head) head.rotation.y = Math.sin(t * 0.7) * 0.15;
          break;
        case 'special': {
          const e = t - b.started;
          specialMove(species, e, t, { root, head, tail, earLeft, earRight, eyes, legs, knees, ankles, rest, lie });
          break;
        }
        case 'squat': {
          // accroupi, queue levée, petit frisson d'effort
          sitDown(0.75, lie, root, legs, head, knees, ankles);
          if (root) root.position.y += Math.sin(t * 38) * 0.01;
          if (tail) tail.rotation.set(-0.9, 0, 0);
          eyes?.scale.set(1, 0.3, 1);
          break;
        }
        default:
          break;
      }
      if (emotion === 'triste') {
        // Tête basse, oreilles tombantes, queue immobile.
        if (head) head.rotation.x = Math.max(head.rotation.x, 0.3);
        earLeft?.rotation.set(0, 0, 0.45);
        earRight?.rotation.set(0, 0, -0.45);
        if (tail) tail.rotation.y = Math.sin(t * 0.8) * 0.05;
        eyes?.scale.set(1, Math.min(eyes.scale.y, 0.6), 1);
      } else if (emotion === 'colere') {
        // Oreilles couchées en arrière, queue qui fouette.
        earLeft?.rotation.set(-0.6, 0, 0.3);
        earRight?.rotation.set(-0.6, 0, -0.3);
        if (tail) tail.rotation.y = Math.sin(t * 14) * 0.5;
        eyes?.scale.set(1, Math.min(eyes.scale.y, 0.5), 1);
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
      // temps depuis le début du geste en cours (chaque geste démarre doucement)
      const e = t - b.variantStart;
      const gait = GAITS[species];
      const hand = c.caressX; // −1 (doigt à gauche) … 1 (à droite)
      // Base de toute caresse : il vit sous la main.
      // yeux mi-clos de plaisir avec de lents clignements
      eyes?.scale.set(1, 0.18 + Math.max(0, Math.sin(t * 0.9)) * 0.25, 1);
      if (!napping) {
        // la tête suit le doigt et pousse contre la main
        if (head) {
          head.rotation.y = hand * 0.45 + Math.sin(t * 1.3) * 0.06;
          head.rotation.z = -hand * 0.3 + Math.sin(t * 1.7) * 0.05;
          head.rotation.x = -0.18 + Math.sin(t * 2.2) * 0.07;
        }
        // il se penche vers la main, en se balançant doucement
        if (root) {
          root.rotation.z = -hand * 0.09 + Math.sin(t * 1.4) * 0.035;
          root.position.x = hand * 0.035;
        }
        // oreilles en arrière (il se laisse faire)
        earLeft?.rotation.set(-0.35, 0, 0.35 + Math.sin(t * 3) * 0.05);
        earRight?.rotation.set(-0.35, 0, -0.35 - Math.sin(t * 3) * 0.05);
        // il change d'appui d'une patte arrière à l'autre
        const shift = Math.sin(t * 1.2) * 0.12;
        if (kbl) kbl.rotation.x = rest(kbl) + Math.max(0, shift);
        if (kbr) kbr.rotation.x = rest(kbr) + Math.max(0, -shift);
        // queue : comme il l'exprime selon son espèce (le chien la remue fort)
        if (tail) {
          tail.rotation.y = Math.sin(t * Math.max(3, gait.idleWag)) * (gait.tailAmp + 0.15);
          tail.rotation.x = gait.tailLift - 0.1;
        }
      }
      // Puis, toutes les 2-3 s, un geste différent.
      switch (napping ? 'purr' : b.caressVariant) {
        case 'lean': // se frotte contre la main (tête qui roule d'un côté à l'autre)
          if (head) head.rotation.z += Math.sin(e * 4) * 0.25;
          if (root) root.rotation.y = Math.sin(e * 2) * 0.12;
          break;
        case 'wiggle': // se trémousse de joie
          if (root) {
            root.rotation.z += Math.sin(e * 12) * 0.1;
            root.position.y += Math.abs(Math.sin(e * 12)) * 0.02;
          }
          if (tail) tail.rotation.y = Math.sin(t * 16) * 0.7;
          break;
        case 'melt': // fond de plaisir : se couche à moitié en roulant sur le côté
          if (root) {
            const roll = Math.min(1, e / 0.8);
            root.rotation.z = -Math.sign(hand || 1) * 0.55 * roll;
            root.position.y = -0.06 * roll;
          }
          for (const leg of [fl, fr]) if (leg) leg.rotation.x = rest(leg) - 0.3 + Math.sin(t * 3) * 0.15;
          if (head) head.rotation.x = 0.1;
          break;
        case 'paw': // pétrit avec les pattes avant, comme un chat heureux
          if (kfl) kfl.rotation.x = rest(kfl) + Math.max(0, Math.sin(t * 5)) * 0.8;
          if (kfr) kfr.rotation.x = rest(kfr) + Math.max(0, -Math.sin(t * 5)) * 0.8;
          if (fl) fl.rotation.x = rest(fl) - Math.max(0, Math.sin(t * 5)) * 0.3;
          if (fr) fr.rotation.x = rest(fr) - Math.max(0, -Math.sin(t * 5)) * 0.3;
          break;
        case 'purr': // ronronne : petit frisson de tout le corps
          if (root) {
            root.rotation.z += Math.sin(t * 40) * 0.012;
            root.position.y += Math.sin(t * 40) * 0.004;
          }
          if (tail && !napping) tail.rotation.y = Math.sin(t * 2) * 0.3;
          break;
        case 'stretch': {
          // s'étire de bonheur : pattes avant tendues, poitrail bas, derrière en l'air
          const k = Math.sin(Math.min(1, e / 1.6) * Math.PI);
          if (root) root.rotation.x = 0.28 * k;
          for (const leg of [fl, fr]) if (leg) leg.rotation.x = rest(leg) - 0.9 * k;
          for (const kn of [kfl, kfr]) if (kn) kn.rotation.x = rest(kn) + 0.3 * k;
          if (head) head.rotation.x = -0.3 * k;
          break;
        }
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
          case 'yawn':
            // Il bâille en s'étirant : pattes avant tendues, museau vers le ciel.
            if (head) head.rotation.x = -0.35 * Math.sin((e / duration) * Math.PI);
            eyes?.scale.set(1, 0.12, 1);
            if (root) root.rotation.x = 0.15 * Math.sin((e / duration) * Math.PI);
            fl?.rotation.set(-0.7 * Math.sin((e / duration) * Math.PI), 0, 0);
            fr?.rotation.set(-0.7 * Math.sin((e / duration) * Math.PI), 0, 0);
            break;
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

    // Mouvements fluides : chaque partie glisse vers sa pose au lieu d'y sauter
    // (sauf les clignements d'yeux, qui doivent rester vifs).
    const k = 1 - Math.exp(-delta * 13);
    for (const obj of [root, head, tail, earLeft, earRight, ...legs, ...knees, ...ankles]) {
      if (!obj) continue;
      const prev = smooth.get(obj);
      if (prev) {
        obj.rotation.x = prev.rx + (obj.rotation.x - prev.rx) * k;
        obj.rotation.y = prev.ry + (obj.rotation.y - prev.ry) * k;
        obj.rotation.z = prev.rz + (obj.rotation.z - prev.rz) * k;
        obj.position.x = prev.px + (obj.position.x - prev.px) * k;
        obj.position.y = prev.py + (obj.position.y - prev.py) * k;
        obj.position.z = prev.pz + (obj.position.z - prev.pz) * k;
      }
      smooth.set(obj, {
        px: obj.position.x,
        rx: obj.rotation.x,
        ry: obj.rotation.y,
        rz: obj.rotation.z,
        py: obj.position.y,
        pz: obj.position.z,
      });
    }
  });

  return (
    <group ref={mover}>
      {/* ombre douce qui le suit */}
      <mesh
        geometry={GEO.disc}
        material={mat('#3A2A20', 0.16)}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.002, 0]}
        scale={[0.42, 0.72, 1]}
      />
      <group ref={body}>
        <CreatureModel species={species} outfit={outfit} look={look} />
      </group>
    </group>
  );
}

/**
 * Le modèle 3D (des centaines de formes avec la fourrure) : reconstruit seulement si l'espèce,
 * la tenue ou les couleurs changent — pas à chaque cœur ou rechargement de la fiche.
 */
const CreatureModel = memo(
  function CreatureModel({ species, outfit, look }: { species: PetSpecies; outfit?: Outfit; look?: PetLook }) {
    const Creature = CREATURES[species];
    return <Creature outfit={outfit} look={look} />;
  },
  (a, b) =>
    a.species === b.species &&
    JSON.stringify(a.outfit) === JSON.stringify(b.outfit) &&
    JSON.stringify(a.look) === JSON.stringify(b.look),
);
