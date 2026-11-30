import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import { useEffect, useRef, type RefObject } from 'react';
import type * as THREE from 'three';

import type { MoodTier, PetSpecies } from '@/lib/pet';
import { colors } from '@/theme';

import { CREATURES } from './creatures';
import { GEO, mat, PART } from './parts';

export type PetReaction = 'pat' | 'love' | 'eat' | 'refuse';

/**
 * Commandes partagées entre les gestes (couche React Native) et la scène 3D.
 * Objet mutable lu à chaque image : pas de re-rendu React pendant les gestes.
 */
export type PetControls = {
  rotY: number;
  tilt: number;
  velY: number;
  dragging: boolean;
  /** Vrai tant qu'on le caresse du doigt (réaction continue). */
  caressing: boolean;
  pending: PetReaction | null;
};

export function createPetControls(): PetControls {
  return { rotY: 0.5, tilt: 0, velY: 0, dragging: false, caressing: false, pending: null };
}

const REACTION_DURATION: Record<PetReaction, number> = { pat: 0.9, love: 1.6, eat: 1.5, refuse: 1.1 };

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
      {/* sol + ombre douce */}
      <mesh geometry={GEO.disc} material={mat('#EFE2CC')} rotation={[-Math.PI / 2, 0, 0]} scale={1.25} />
      <mesh
        geometry={GEO.disc}
        material={mat('#C9B79C', 0.45)}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.002, 0]}
        scale={0.5}
      />
      <AnimatedCreature {...props} />
    </Canvas>
  );
}

function LookAt() {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.lookAt(0, 0.82, 0);
  }, [camera]);
  return null;
}

function AnimatedCreature({ species, mood, chubby, controlsRef }: Parameters<typeof PetScene>[0]) {
  const spin = useRef<THREE.Group>(null);
  const reaction = useRef<{ kind: PetReaction; start: number } | null>(null);
  const roundness = useRef(chubby / 100);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const c = controlsRef.current;

    if (c.pending) {
      reaction.current = { kind: c.pending, start: t };
      c.pending = null;
    }

    // Rotation au doigt, avec un peu d'inertie quand on lâche.
    if (!c.dragging) {
      c.rotY += c.velY * delta;
      c.velY *= Math.pow(0.05, delta);
      c.tilt *= Math.pow(0.08, delta);
    }
    const model = spin.current;
    if (!model) return;
    model.rotation.y = c.rotY;
    model.rotation.x = c.tilt;
    // Parties animées, retrouvées par leur nom (cf. PART dans parts.tsx).
    const part = (name: string) => model.getObjectByName(name);
    const root = part(PART.root);
    const head = part(PART.head);
    const tail = part(PART.tail);
    const earLeft = part(PART.earLeft);
    const earRight = part(PART.earRight);
    const eyes = part(PART.eyes);

    const sick = mood === 'malade';
    const hungry = mood === 'affame' || mood === 'creux';
    const joyful = mood === 'anges';
    const speed = sick ? 0.45 : mood === 'affame' ? 0.75 : joyful ? 1.3 : 1;

    // Rondeur : le ventre s'arrondit (transition douce quand elle change).
    roundness.current += (chubby / 100 - roundness.current) * Math.min(1, delta * 3);
    const r = roundness.current;
    part(PART.tummy)?.scale.set(1 + 0.55 * r, 1 + 0.2 * r, 1 + 0.45 * r);

    // Respiration, tête qui bouge doucement, queue qui remue, clignement des yeux.
    const breath = Math.sin(t * 2.2 * speed);
    root?.scale.set(1 + breath * 0.012, 1 + breath * 0.028, 1 + breath * 0.012);
    // Aux anges : petit saut de joie toutes les 3 secondes.
    const hop = joyful && t % 3 < 0.4 ? Math.sin(((t % 3) / 0.4) * Math.PI) * 0.08 : 0;
    if (root) root.position.y = hop;
    if (head) {
      head.rotation.z = Math.sin(t * 0.8 * speed) * 0.06;
      head.rotation.x = sick
        ? 0.32
        : mood === 'affame'
          ? 0.2 + Math.sin(t * 0.5) * 0.04
          : hungry
            ? 0.1 + Math.sin(t * 0.5) * 0.04
            : Math.sin(t * 0.6) * 0.05;
      head.rotation.y = 0;
    }
    if (tail) tail.rotation.y = Math.sin(t * 3.2 * speed) * (sick ? 0.05 : joyful ? 0.5 : 0.35);
    const flick = (t % 5.3) < 0.25 ? Math.sin(((t % 5.3) / 0.25) * Math.PI) * 0.25 : 0;
    if (earLeft) earLeft.rotation.z = flick;
    if (earRight) earRight.rotation.z = -flick * 0.6;
    const blinking = t % 3.8 < 0.12;
    eyes?.scale.set(1, sick ? 0.45 : blinking ? 0.12 : 1, 1);

    // Caresse en cours : yeux fermés de plaisir, tête qui se penche vers la main.
    if (c.caressing && !reaction.current) {
      eyes?.scale.set(1, 0.12, 1);
      if (head) {
        head.rotation.z = 0.18 + Math.sin(t * 2) * 0.05;
        head.rotation.x = -0.08;
      }
      if (tail) tail.rotation.y = Math.sin(t * 9) * 0.45;
      root?.scale.set(1.03, 0.97, 1.03);
    }

    // Réactions ponctuelles : tape, câlin, friandise, refus.
    const rx = reaction.current;
    if (rx) {
      const e = t - rx.start;
      const duration = REACTION_DURATION[rx.kind];
      if (e > duration) {
        reaction.current = null;
      } else {
        const fade = 1 - e / duration;
        if (rx.kind === 'refuse') {
          // « non » de la tête
          if (head) {
            head.rotation.y = Math.sin(e * 16) * 0.35 * fade;
            head.rotation.x = 0.1;
          }
          eyes?.scale.set(1, 0.6, 1);
        } else if (rx.kind === 'pat') {
          if (root) root.position.y = Math.abs(Math.sin((e * Math.PI) / 0.45)) * 0.13 * fade;
          eyes?.scale.set(1, 0.25, 1);
          const wiggle = Math.sin(e * 28) * 0.25 * fade;
          if (earLeft) earLeft.rotation.z = wiggle;
          if (earRight) earRight.rotation.z = -wiggle;
          if (tail) tail.rotation.y = Math.sin(e * 18) * 0.6;
        } else if (rx.kind === 'love') {
          if (head) {
            head.rotation.z = Math.sin(e * 5) * 0.25 * fade;
            head.rotation.x = -0.15 * fade;
          }
          eyes?.scale.set(1, 0.12, 1);
          root?.scale.set(1 + 0.06 * fade, 1 - 0.04 * fade, 1 + 0.06 * fade);
          if (tail) tail.rotation.y = Math.sin(e * 12) * 0.5;
        } else {
          // eat : quatre petits coups de tête, puis un saut de joie
          if (e < 1.1) {
            if (head) head.rotation.x = 0.1 + Math.abs(Math.sin((e * Math.PI) / 0.28)) * 0.32;
            eyes?.scale.set(1, 0.3, 1);
          } else if (root) {
            root.position.y = Math.sin(((e - 1.1) / 0.4) * Math.PI) * 0.18;
          }
          if (head) head.rotation.y = 0;
        }
      }
    }
  });

  const Creature = CREATURES[species];
  return (
    <group ref={spin}>
      <Creature />
    </group>
  );
}
