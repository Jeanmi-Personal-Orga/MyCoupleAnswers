import type { PetSpecies } from '@/lib/pet';
import { petColors, shade, type PetLook } from '@/lib/pet-look';
import type { Outfit } from '@/lib/progress';

import { Ball, Capsule, Cone, Cylinder, Quadruped } from './parts';
import { wearFor } from './wardrobe';

const NOSE = '#2E211C';
const PINK = '#E9A3AE';

type V3 = [number, number, number];

type CreatureProps = { outfit?: Outfit; look?: PetLook };

/** Petite bouche en « w » sous la truffe (repère de la tête). */
function Mouth({ y = -0.2, z = 0.42, color = '#6B3A3A', width = 0.05 }) {
  return (
    <>
      {[-1, 1].map((s) => (
        <Capsule
          key={s}
          color={color}
          finish="matte"
          position={[s * width * 0.5, y, z]}
          scale={[0.008, width * 0.35, 0.008]}
          rotation={[0, 0, -s * 1.0]}
        />
      ))}
    </>
  );
}

/** Le corps commun, habillé avec les articles de la boutique. */
function Dressed({ outfit, ...props }: Parameters<typeof Quadruped>[0] & CreatureProps) {
  return <Quadruped {...props} wear={wearFor(outfit, props)} />;
}

/**
 * Queue en chapelet de boules le long d'une courbe (repère de la queue : +z = vers la tête).
 * `at(u)` donne la position pour u ∈ [0, 1] ; le rayon va de `r0` (base) à `r1` (bout).
 */
function Tail({
  color,
  tip,
  tipFrom = 1,
  n = 9,
  r0,
  r1,
  at,
}: {
  color: string;
  tip?: string;
  tipFrom?: number;
  n?: number;
  r0: number;
  r1: number;
  at: (u: number) => V3;
}) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const u = i / (n - 1);
        return <Ball key={i} color={tip && u >= tipFrom ? tip : color} position={at(u)} scale={r0 + (r1 - r0) * u} />;
      })}
    </>
  );
}

/** Moustaches : 3 de chaque côté, en éventail. */
function Whiskers({ y = -0.12, z = 0.42, spread = 0.1, length = 0.2 }) {
  return (
    <>
      {[-1, 1].map((s) =>
        [-0.18, 0, 0.18].map((tilt) => (
          <Cylinder
            key={`${s}${tilt}`}
            color="#FFFDF8"
            finish="matte"
            position={[s * (spread + length * 0.45), y + tilt * 0.12, z]}
            scale={[0.005, length, 0.005]}
            rotation={[0, s * 0.25, Math.PI / 2 + s * tilt]}
          />
        )),
      )}
    </>
  );
}

/** Chat tigré roux : oreilles triangulaires, coussinets de moustaches, yeux verts aux pupilles fendues. */
function Chat({ outfit, look }: CreatureProps) {
  const c = petColors('chat', look);
  const body = c.coat;
  const stripe = c.accent;
  const cream = c.belly;
  const ear = (side: 1 | -1) => (
    <group rotation={[-0.1, side * 0.25, side * -0.2]}>
      <Cone color={body} position={[0, 0.12, 0]} scale={[0.2, 0.34, 0.1]} />
      <Cone color={PINK} position={[0, 0.1, 0.035]} scale={[0.12, 0.24, 0.05]} />
      {/* touffe claire à l'intérieur */}
      <Cone color={cream} position={[0, 0.05, 0.05]} scale={[0.06, 0.12, 0.03]} />
    </group>
  );
  return (
    <Dressed
      outfit={outfit}
      body={body}
      belly={cream}
      paws={cream}
      legLength={0.92}
      legWidth={1.2}
      torso={{ width: 1.04, height: 1.02 }}
      headScale={[0.52, 0.44, 0.46]}
      ears={{ left: ear(-1), right: ear(1) }}
      eyes={{ iris: c.eyes, pupil: 'slit', size: 0.085, spread: 0.19 }}
      snout={
        <>
          {[-1, 1].map((s) => (
            <Ball key={s} color={cream} position={[s * 0.075, -0.15, 0.39]} scale={[0.1, 0.08, 0.08]} />
          ))}
          <Ball color={cream} position={[0, -0.22, 0.36]} scale={[0.08, 0.05, 0.06]} />
          <Ball color="#D98C8C" finish="gloss" position={[0, -0.09, 0.45]} scale={[0.04, 0.028, 0.03]} />
          <Mouth y={-0.155} z={0.455} />
          <Whiskers />
        </>
      }
      headExtras={
        // « M » tigré du front + joues
        <>
          {[-0.11, 0, 0.11].map((x) => (
            <Ball
              key={x}
              color={stripe}
              position={[x, 0.3, 0.3]}
              scale={[0.022, 0.08, 0.02]}
              rotation={[0.6, 0, x * 2]}
            />
          ))}
          {[-1, 1].map((s) => (
            <Ball
              key={s}
              color={stripe}
              position={[s * 0.4, -0.02, 0.18]}
              scale={[0.02, 0.04, 0.08]}
              rotation={[0, s * 0.8, 0]}
            />
          ))}
        </>
      }
      tail={
        <Tail
          color={c.tail}
          tip={stripe}
          tipFrom={0.8}
          r0={0.06}
          r1={0.045}
          n={18}
          at={(u) => [0, Math.sin(u * 1.4) * 0.42, -0.05 - u * 0.3 + Math.max(0, u - 0.6) * 0.35]}
        />
      }
    />
  );
}

/** Renard roux : museau long et fin, oreilles noires au bout, « chaussettes » noires, queue touffue au bout blanc. */
function Renard({ outfit, look }: CreatureProps) {
  const c = petColors('renard', look);
  const body = c.coat;
  const cream = c.belly;
  const dark = c.accent;
  const ear = (side: 1 | -1) => (
    <group rotation={[-0.05, side * 0.2, side * -0.16]}>
      <Cone color={body} position={[0, 0.15, 0]} scale={[0.19, 0.42, 0.1]} />
      <Cone color={cream} position={[0, 0.12, 0.035]} scale={[0.11, 0.3, 0.05]} />
      <Cone color={dark} position={[0, 0.31, 0.005]} scale={[0.08, 0.12, 0.09]} />
    </group>
  );
  return (
    <Dressed
      outfit={outfit}
      body={body}
      belly={cream}
      legs={dark}
      legWidth={1.05}
      headScale={[0.5, 0.42, 0.46]}
      ears={{ left: ear(-1), right: ear(1) }}
      eyes={{
        iris: c.eyes,
        pupil: 'slit',
        size: 0.085,
        spread: 0.2,
        height: 0.08,
      }}
      snout={
        <>
          {/* joues blanches et long museau */}
          {[-1, 1].map((s) => (
            <Ball key={s} color={cream} position={[s * 0.2, -0.13, 0.27]} scale={[0.17, 0.14, 0.14]} />
          ))}
          <Cone
            color={body}
            position={[0, -0.04, 0.55]}
            scale={[0.15, 0.36, 0.12]}
            rotation={[Math.PI / 2 + 0.12, 0, 0]}
          />
          <Cone
            color={cream}
            position={[0, -0.13, 0.53]}
            scale={[0.13, 0.32, 0.08]}
            rotation={[Math.PI / 2 + 0.05, 0, 0]}
          />
          <Ball color={NOSE} finish="gloss" position={[0, -0.09, 0.72]} scale={[0.05, 0.04, 0.04]} />
        </>
      }
      tail={
        <Tail
          color={c.tail}
          tip={cream}
          tipFrom={0.82}
          n={16}
          r0={0.11}
          r1={0.13}
          at={(u) => [0, 0.02 - Math.sin(u * 2.2) * 0.12 + u * 0.05, -0.08 - u * 0.48]}
        />
      }
    />
  );
}

/** Lapin : longues oreilles, gros arrière-train, pattes avant courtes, queue en pompon. */
function Lapin({ outfit, look }: CreatureProps) {
  const c = petColors('lapin', look);
  const body = c.coat;
  const light = c.belly;
  const ear = (side: 1 | -1) => (
    <group position={[-side * 0.1, 0.0, -0.04]} rotation={[-0.35, side * 0.2, side * -0.14]}>
      <Capsule color={body} position={[0, 0.34, 0]} scale={[0.085, 0.3, 0.045]} />
      <Capsule color={c.accent} position={[0, 0.34, 0.03]} scale={[0.05, 0.25, 0.02]} />
    </group>
  );
  return (
    <Dressed
      outfit={outfit}
      body={body}
      belly={light}
      paws={light}
      legLength={0.62}
      legWidth={1.45}
      hindFoot={2}
      fur={0.04}
      headSize={1.1}
      headScale={[0.46, 0.44, 0.5]}
      torso={{ width: 1.15, height: 1.12, rump: 1.3, neck: 0.6 }}
      ears={{ left: ear(-1), right: ear(1) }}
      eyes={{
        iris: c.eyes,
        size: 0.095,
        spread: 0.27,
        height: 0.07,
        depth: 0.33,
      }}
      snout={
        <>
          {[-1, 1].map((s) => (
            <Ball key={s} color={light} position={[s * 0.07, -0.15, 0.42]} scale={[0.09, 0.08, 0.07]} />
          ))}
          <Ball color={PINK} finish="gloss" position={[0, -0.09, 0.48]} scale={[0.035, 0.025, 0.025]} />
          <Mouth y={-0.165} z={0.47} width={0.04} />
          <Whiskers y={-0.14} z={0.44} length={0.14} />
        </>
      }
      tail={
        // pompon tout doux
        <>
          <Ball color={c.tail} position={[0, 0.0, 0.05]} scale={0.1} />
          <Ball color={shade(c.tail, 0.25)} position={[0, 0.03, -0.01]} scale={0.07} />
        </>
      }
    />
  );
}

/** Panda roux : masque blanc, pattes et ventre noirs, longue queue annelée. */
function PandaRoux({ outfit, look }: CreatureProps) {
  const c = petColors('panda_roux', look);
  const body = c.coat;
  const dark = c.accent;
  const light = c.belly;
  const ear = (side: 1 | -1) => (
    <group rotation={[0, side * 0.2, side * -0.3]}>
      <Ball color={light} position={[0, 0.05, 0]} scale={[0.15, 0.15, 0.06]} />
      <Ball color={body} position={[0, 0.04, 0.025]} scale={[0.1, 0.1, 0.04]} />
    </group>
  );
  return (
    <Dressed
      outfit={outfit}
      body={body}
      belly={dark}
      legs={dark}
      legLength={0.7}
      legWidth={1.45}
      fur={0.034}
      torso={{ width: 1.1, height: 1.0, neck: 0.8 }}
      headScale={[0.54, 0.44, 0.44]}
      ears={{ left: ear(-1), right: ear(1) }}
      eyes={{ iris: c.eyes, size: 0.08, spread: 0.2, height: 0.05 }}
      snout={
        <>
          <Ball color={light} position={[0, -0.14, 0.34]} scale={[0.22, 0.13, 0.13]} />
          <Ball color={NOSE} finish="gloss" position={[0, -0.09, 0.46]} scale={[0.045, 0.035, 0.035]} />
          <Mouth y={-0.16} z={0.465} />
        </>
      }
      headExtras={
        <>
          {/* sourcils blancs et larmes rousses du masque */}
          {[-1, 1].map((s) => (
            <group key={s}>
              <Ball color={light} position={[s * 0.18, 0.18, 0.37]} scale={[0.08, 0.045, 0.04]} />
              <Ball color={light} position={[s * 0.36, -0.08, 0.25]} scale={[0.09, 0.12, 0.08]} />
              <Ball
                color={shade(body, -0.35)}
                position={[s * 0.2, -0.06, 0.4]}
                scale={[0.045, 0.1, 0.02]}
                rotation={[0, 0, s * -0.3]}
              />
            </group>
          ))}
        </>
      }
      tail={
        <>
          {Array.from({ length: 9 }, (_, i) => {
            const u = i / 8;
            return (
              <Ball
                key={i}
                color={Math.floor(i / 2) % 2 === 0 ? c.tail : shade(c.tail, 0.5)}
                position={[0, -0.02 + Math.sin(u * 2) * 0.06, -0.08 - u * 0.62]}
                scale={0.12 - u * 0.025}
              />
            );
          })}
        </>
      }
    />
  );
}

/** Chien (golden) : museau carré, oreilles tombantes, queue en panache. */
function Chien({ outfit, look }: CreatureProps) {
  const c = petColors('chien', look);
  const body = c.coat;
  const cream = c.belly;
  const ear = (side: 1 | -1) => (
    <Ball
      color={c.accent}
      position={[side * 0.1, -0.2, 0.02]}
      scale={[0.1, 0.24, 0.07]}
      rotation={[0.1, 0, side * 0.25]}
    />
  );
  return (
    <Dressed
      outfit={outfit}
      body={body}
      belly={cream}
      legLength={0.95}
      legWidth={1.35}
      torso={{ width: 1.08, height: 1.05 }}
      headScale={[0.48, 0.44, 0.46]}
      ears={{ left: ear(-1), right: ear(1) }}
      eyes={{ iris: c.eyes, size: 0.075, spread: 0.19, height: 0.09 }}
      snout={
        <>
          <Ball color={cream} position={[0, -0.12, 0.42]} scale={[0.19, 0.15, 0.2]} />
          <Ball color={body} position={[0, -0.03, 0.42]} scale={[0.16, 0.08, 0.17]} />
          <Ball color={NOSE} finish="gloss" position={[0, -0.05, 0.6]} scale={[0.07, 0.05, 0.045]} />
          <Ball
            color="#E37583"
            finish="gloss"
            position={[0, -0.25, 0.5]}
            scale={[0.05, 0.02, 0.06]}
            rotation={[0.4, 0, 0]}
          />
        </>
      }
      tail={
        <Tail
          color={c.tail}
          tip={cream}
          tipFrom={0.75}
          n={13}
          r0={0.06}
          r1={0.07}
          at={(u) => [0, Math.sin(u * 1.3) * 0.3, -0.06 - u * 0.25]}
        />
      }
    />
  );
}

/** Axolotl : bas sur pattes, tête large et plate, branchies roses, longue queue à nageoire. */
function Axolotl({ outfit, look }: CreatureProps) {
  const c = petColors('axolotl', look);
  const body = c.coat;
  const gill = c.accent;
  const gills = (side: 1 | -1) =>
    [0.18, 0.05, -0.08].map((y, i) => (
      <group key={y} position={[side * 0.5, y, -0.12]} rotation={[0, 0, side * -(0.7 + i * 0.45)]}>
        <Capsule color={gill} position={[0, 0.15, 0]} scale={[0.035, 0.12, 0.035]} />
        {/* petites franges */}
        {[0.06, 0.14, 0.22].map((f) => (
          <Ball key={f} color={shade(gill, 0.3)} position={[side * 0.03, f, 0]} scale={[0.04, 0.018, 0.02]} />
        ))}
      </group>
    ));
  return (
    <Dressed
      outfit={outfit}
      body={body}
      belly={c.belly}
      legLength={0.5}
      fur={0}
      headSize={1.12}
      headScale={[0.62, 0.36, 0.48]}
      torso={{ width: 0.95, height: 0.75, neck: 0.15 }}
      headExtras={
        <>
          {gills(-1)}
          {gills(1)}
          {/* petit sourire */}
          <Ball color="#A8486A" position={[0, -0.13, 0.44]} scale={[0.12, 0.012, 0.01]} />
        </>
      }
      bodyExtras={
        // crête dorsale
        <Ball color={shade(body, -0.08)} opacity={0.85} position={[0, 0.17, -0.1]} scale={[0.015, 0.07, 0.4]} />
      }
      tail={
        <>
          <Ball color={c.tail} position={[0, -0.08, -0.25]} scale={[0.1, 0.13, 0.4]} rotation={[0.1, 0, 0]} />
          <Ball
            color={shade(c.tail, -0.08)}
            opacity={0.85}
            position={[0, -0.04, -0.33]}
            scale={[0.015, 0.2, 0.4]}
            rotation={[0.1, 0, 0]}
          />
        </>
      }
      eyes={{
        iris: c.eyes,
        size: 0.055,
        spread: 0.3,
        height: 0.08,
        depth: 0.37,
      }}
    />
  );
}

export const CREATURES: Record<PetSpecies, (props: CreatureProps) => React.JSX.Element> = {
  chat: Chat,
  renard: Renard,
  lapin: Lapin,
  panda_roux: PandaRoux,
  chien: Chien,
  axolotl: Axolotl,
};
