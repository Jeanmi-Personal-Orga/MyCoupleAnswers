import type { PetSpecies } from '@/lib/pet';
import { petColors, shade, type PetLook } from '@/lib/pet-look';
import type { Outfit } from '@/lib/progress';

import { Ball, Capsule, Cone, Cylinder, Ear, FurTail, Quadruped } from './parts';
import { wearFor } from './wardrobe';

const NOSE = '#2E211C';
const PINK = '#E9A3AE';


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
    <Ear
      shape="pointy"
      color={body}
      inner={PINK}
      size={[0.36, 0.38, 0.12]}
      rotation={[-0.12, side * 0.3, side * -0.22]}
    />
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
        <FurTail
          id={`chat-${c.tail}-${stripe}`}
          baseColor={c.tail}
          points={[
            [0, 0, 0],
            [0, 0.12, -0.12],
            [0, 0.32, -0.2],
            [0, 0.46, -0.13],
            [0, 0.52, -0.03],
          ]}
          radius={(u) => 0.065 - u * 0.02}
          colorAt={(u) => (u > 0.82 ? stripe : c.tail)}
          fur={0.022}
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
    <Ear
      shape="pointy"
      color={body}
      inner={cream}
      tip={dark}
      size={[0.4, 0.52, 0.12]}
      rotation={[-0.08, side * 0.25, side * -0.18]}
    />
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
        <FurTail
          id={`renard-${c.tail}-${cream}`}
          baseColor={c.tail}
          points={[
            [0, 0, 0],
            [0, -0.06, -0.25],
            [0, -0.04, -0.5],
            [0, 0.05, -0.72],
          ]}
          radius={(u) => 0.07 + 0.1 * Math.sin(Math.PI * Math.min(1, u * 1.05))}
          colorAt={(u) => (u > 0.8 ? cream : c.tail)}
          fur={0.045}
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
    <Ear
      shape="long"
      color={body}
      inner={c.accent}
      size={[0.18, 0.62, 0.08]}
      position={[-side * 0.1, 0, -0.04]}
      rotation={[-0.35, side * 0.2, side * -0.14]}
    />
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
    // grandes oreilles bordées de blanc, roux dedans
    <Ear
      shape="round"
      color={light}
      inner={body}
      size={[0.32, 0.32, 0.1]}
      rotation={[-0.05, side * 0.2, side * -0.35]}
    />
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
        <FurTail
          id={`panda-${c.tail}`}
          baseColor={c.tail}
          points={[
            [0, 0, 0],
            [0, -0.05, -0.3],
            [0, -0.02, -0.6],
            [0, 0.08, -0.86],
          ]}
          radius={(u) => 0.085 + 0.04 * Math.sin(Math.PI * u)}
          // anneaux clairs et roux en alternance
          colorAt={(u) => (Math.floor(u * 8) % 2 === 1 ? shade(c.tail, 0.5) : c.tail)}
          fur={0.04}
        />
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
    // oreilles tombantes le long des joues
    <Ear
      shape="drop"
      color={c.accent}
      size={[0.22, 0.34, 0.09]}
      position={[side * 0.2, 0.04, 0.02]}
      rotation={[0.1, side * 0.15, side * 0.32]}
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
        <FurTail
          id={`chien-${c.tail}-${cream}`}
          baseColor={c.tail}
          points={[
            [0, 0, 0],
            [0, 0.15, -0.1],
            [0, 0.3, -0.12],
            [0, 0.4, -0.04],
          ]}
          radius={(u) => 0.055 + 0.03 * Math.sin(Math.PI * u)}
          colorAt={(u) => (u > 0.78 ? cream : c.tail)}
          fur={0.04}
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
