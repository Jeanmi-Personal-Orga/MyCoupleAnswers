import type { PetSpecies } from '@/lib/pet';
import { petColors, shade, type PetLook } from '@/lib/pet-look';
import type { Outfit } from '@/lib/progress';

import { Ball, Capsule, Cone, Cylinder, Ear, FurBall, FurTail, Quadruped } from './parts';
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

/** Petite queue ronde (ours, koala, panda, mouton…). */
function Stub({ color, size = 0.07, y = 0 }: { color: string; size?: number; y?: number }) {
  return <FurBall color={color} position={[0, y, 0.04]} scale={[size, size * 0.9, size * 0.8]} fur={0.25} />;
}

/** Panda géant : tout rond, blanc, pattes et épaules noires, taches noires autour des yeux. */
function Panda({ outfit, look }: CreatureProps) {
  const c = petColors('panda', look);
  const dark = c.accent;
  const ear = (side: 1 | -1) => (
    <Ear shape="round" color={dark} size={[0.26, 0.24, 0.12]} rotation={[-0.05, side * 0.2, side * -0.4]} />
  );
  return (
    <Dressed
      outfit={outfit}
      body={c.coat}
      belly={c.belly}
      legs={dark}
      legLength={0.72}
      legWidth={1.8}
      fur={0.04}
      size={1.08}
      torso={{ width: 1.25, height: 1.18, neck: 0.55, rump: 1.15 }}
      headSize={1.08}
      headScale={[0.54, 0.47, 0.47]}
      ears={{ left: ear(-1), right: ear(1) }}
      eyes={{ iris: c.eyes, size: 0.06, spread: 0.19, height: 0.06, blush: null }}
      snout={
        <>
          <Ball color={c.belly} position={[0, -0.14, 0.36]} scale={[0.2, 0.14, 0.13]} />
          <Ball color={NOSE} finish="gloss" position={[0, -0.08, 0.47]} scale={[0.07, 0.045, 0.04]} />
          <Mouth y={-0.17} z={0.475} />
        </>
      }
      headExtras={
        // les célèbres taches en goutte, penchées vers l'extérieur
        <>
          {[-1, 1].map((s) => (
            <Ball
              key={s}
              color={dark}
              position={[s * 0.17, 0.04, 0.41]}
              scale={[0.11, 0.15, 0.07]}
              rotation={[0, s * 0.35, s * 0.55]}
            />
          ))}
        </>
      }
      bodyExtras={
        // bande noire des épaules
        <FurBall color={dark} position={[0, 0.02, 0.2]} scale={[0.29, 0.29, 0.15]} fur={0.08} />
      }
      tail={<Stub color={c.tail} />}
    />
  );
}

/** Koala : gris, grosses oreilles en pompon blanc, grand nez noir ovale, pas de queue. */
function Koala({ outfit, look }: CreatureProps) {
  const c = petColors('koala', look);
  const ear = (side: 1 | -1) => (
    <group position={[side * 0.08, -0.02, 0]} rotation={[0, 0, side * -0.3]}>
      <FurBall color={c.coat} position={[0, 0.12, 0]} scale={[0.22, 0.2, 0.09]} fur={0.6} />
      <FurBall color={c.accent} position={[0, 0.12, 0.05]} scale={[0.16, 0.14, 0.05]} fur={0.9} />
    </group>
  );
  return (
    <Dressed
      outfit={outfit}
      body={c.coat}
      belly={c.belly}
      legLength={0.7}
      legWidth={1.6}
      fur={0.045}
      torso={{ width: 1.15, height: 1.12, neck: 0.5 }}
      headSize={1.12}
      headScale={[0.54, 0.46, 0.44]}
      ears={{ left: ear(-1), right: ear(1) }}
      eyes={{ iris: c.eyes, size: 0.055, spread: 0.2, height: 0.08, blush: null }}
      snout={
        <>
          {/* le grand nez de cuir */}
          <Ball color="#2B2524" finish="gloss" position={[0, -0.05, 0.43]} scale={[0.1, 0.15, 0.08]} />
          <Ball color={c.belly} position={[0, -0.24, 0.34]} scale={[0.12, 0.06, 0.08]} />
        </>
      }
      tail={<Stub color={c.tail} size={0.05} />}
    />
  );
}

/** Ourson brun : rond, museau clair, petites oreilles rondes, grosses pattes. */
function Ours({ outfit, look }: CreatureProps) {
  const c = petColors('ours', look);
  const ear = (side: 1 | -1) => (
    <Ear
      shape="round"
      color={c.coat}
      inner={c.accent}
      size={[0.22, 0.2, 0.1]}
      rotation={[-0.05, side * 0.2, side * -0.35]}
    />
  );
  return (
    <Dressed
      outfit={outfit}
      body={c.coat}
      belly={c.belly}
      legs={c.accent}
      legLength={0.8}
      legWidth={1.75}
      fur={0.042}
      size={1.08}
      torso={{ width: 1.2, height: 1.15, neck: 0.65, rump: 1.1 }}
      headScale={[0.52, 0.46, 0.46]}
      ears={{ left: ear(-1), right: ear(1) }}
      eyes={{ iris: c.eyes, size: 0.06, spread: 0.18, height: 0.09 }}
      snout={
        <>
          <Ball color={c.belly} position={[0, -0.1, 0.4]} scale={[0.17, 0.13, 0.15]} />
          <Ball color={NOSE} finish="gloss" position={[0, -0.04, 0.54]} scale={[0.065, 0.045, 0.04]} />
          <Mouth y={-0.13} z={0.545} />
        </>
      }
      tail={<Stub color={c.tail} size={0.06} />}
    />
  );
}

/** Hamster doré : une boule, toutes petites pattes, joues gonflées, oreilles roses. */
function Hamster({ outfit, look }: CreatureProps) {
  const c = petColors('hamster', look);
  const ear = (side: 1 | -1) => (
    <Ear
      shape="round"
      color={c.coat}
      inner={c.accent}
      size={[0.17, 0.17, 0.07]}
      position={[-side * 0.03, -0.04, 0]}
      rotation={[-0.1, side * 0.3, side * -0.35]}
    />
  );
  return (
    <Dressed
      outfit={outfit}
      body={c.coat}
      belly={c.belly}
      paws={c.accent}
      legLength={0.48}
      legWidth={1.1}
      fur={0.04}
      size={0.78}
      torso={{ width: 1.4, height: 1.3, neck: 0.3, rump: 1.25 }}
      headSize={1.15}
      headScale={[0.52, 0.46, 0.44]}
      ears={{ left: ear(-1), right: ear(1) }}
      eyes={{ iris: c.eyes, size: 0.07, spread: 0.22, height: 0.08, blush: c.accent }}
      snout={
        <>
          {/* bajoues pleines de graines */}
          {[-1, 1].map((s) => (
            <FurBall key={s} color={c.belly} position={[s * 0.25, -0.14, 0.26]} scale={[0.17, 0.15, 0.15]} fur={0.2} />
          ))}
          <Ball color={c.belly} position={[0, -0.12, 0.38]} scale={[0.13, 0.1, 0.09]} />
          <Ball color="#E58C9A" finish="gloss" position={[0, -0.06, 0.46]} scale={[0.035, 0.025, 0.025]} />
          <Mouth y={-0.13} z={0.46} width={0.035} />
          <Whiskers y={-0.1} z={0.42} length={0.14} spread={0.08} />
        </>
      }
      headExtras={
        // tache blanche du front
        <Ball color={c.belly} position={[0, 0.22, 0.36]} scale={[0.05, 0.09, 0.03]} />
      }
      tail={<Stub color={c.tail} size={0.035} y={-0.06} />}
    />
  );
}

/** Cochon rose : peau presque lisse, groin plat à deux narines, oreilles en triangle, queue en tire-bouchon. */
function Cochon({ outfit, look }: CreatureProps) {
  const c = petColors('cochon', look);
  const ear = (side: 1 | -1) => (
    <Ear
      shape="pointy"
      color={c.coat}
      inner={c.accent}
      size={[0.26, 0.28, 0.07]}
      rotation={[0.55, side * 0.25, side * -0.45]}
    />
  );
  const curl = Array.from({ length: 9 }, (_, i): [number, number, number] => {
    const a = i * 0.75;
    return [Math.sin(a) * 0.05, 0.02 + i * 0.012 + Math.cos(a) * 0.05 - 0.05, -i * 0.018];
  });
  return (
    <Dressed
      outfit={outfit}
      body={c.coat}
      belly={c.belly}
      legLength={0.66}
      legWidth={1.4}
      fur={0.006}
      torso={{ width: 1.22, height: 1.15, neck: 0.35, rump: 1.15 }}
      headScale={[0.5, 0.44, 0.46]}
      ears={{ left: ear(-1), right: ear(1) }}
      eyes={{ iris: c.eyes, size: 0.055, spread: 0.18, height: 0.1 }}
      snout={
        <>
          {/* le groin */}
          <Cylinder
            color={c.accent}
            position={[0, -0.08, 0.47]}
            scale={[0.15, 0.12, 0.12]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          {[-1, 1].map((s) => (
            <Ball key={s} color="#9C4D58" position={[s * 0.045, -0.08, 0.53]} scale={[0.025, 0.04, 0.01]} />
          ))}
          <Mouth y={-0.22} z={0.44} width={0.07} />
        </>
      }
      tail={
        <FurTail
          id={`cochon-${c.tail}`}
          baseColor={c.tail}
          points={curl}
          radius={() => 0.018}
          colorAt={() => c.tail}
          fur={0}
        />
      }
    />
  );
}

/** Mouton : grosse toison bouclée, visage et pattes sombres, oreilles à l'horizontale. */
function Mouton({ outfit, look }: CreatureProps) {
  const c = petColors('mouton', look);
  const face = c.accent;
  const ear = (side: 1 | -1) => (
    <Ear
      shape="drop"
      color={face}
      size={[0.13, 0.26, 0.06]}
      position={[side * 0.05, -0.08, 0]}
      rotation={[0.1, 0, side * 1.35]}
    />
  );
  // boucles de laine sur le dos et les flancs
  const curls: [number, number, number, number][] = [];
  for (const z of [-0.42, -0.24, -0.06, 0.12, 0.28]) {
    for (const a of [-1.3, -0.65, 0, 0.65, 1.3])
      curls.push([Math.sin(a) * 0.25, Math.cos(a) * 0.22 - 0.02, z, 0.1 + (a === 0 ? 0.02 : 0)]);
  }
  return (
    <Dressed
      outfit={outfit}
      body={c.coat}
      belly={c.belly}
      legs={face}
      headColor={face}
      legLength={0.85}
      legWidth={1.05}
      fur={0.05}
      torso={{ width: 1.2, height: 1.15, neck: 0.6 }}
      headScale={[0.4, 0.42, 0.5]}
      ears={{ left: ear(-1), right: ear(1) }}
      eyes={{ iris: c.eyes, size: 0.075, spread: 0.2, height: 0.06, depth: 0.42, blush: null }}
      snout={
        <>
          <Ball color={face} position={[0, -0.12, 0.4]} scale={[0.17, 0.15, 0.16]} />
          <Ball color={shade(face, -0.3)} position={[0, -0.1, 0.55]} scale={[0.05, 0.025, 0.02]} />
          <Mouth y={-0.17} z={0.55} color={shade(face, -0.4)} />
        </>
      }
      headExtras={
        // houppette de laine sur le front
        <>
          <FurBall color={c.coat} position={[0, 0.3, 0.12]} scale={[0.22, 0.15, 0.2]} fur={0.8} />
        </>
      }
      bodyExtras={
        <>
          {curls.map(([x, y, z, r]) => (
            <FurBall key={`${x}${z}`} color={c.coat} position={[x, y, z]} scale={r} fur={0.6} />
          ))}
        </>
      }
      tail={<Stub color={c.tail} size={0.08} />}
    />
  );
}

/** Hérisson : dos couvert de piquants, ventre clair, museau pointu et truffe noire. */
function Herisson({ outfit, look }: CreatureProps) {
  const c = petColors('herisson', look);
  const spines: [number, number, number, number][] = [];
  for (let i = 0; i < 9; i++) {
    const z = -0.5 + i * 0.095;
    // rangées décalées en quinconce
    for (let j = 0; j < 9; j++) {
      const a = -1.55 + (j + (i % 2) * 0.5) * 0.36;
      if (a > 1.6) continue;
      spines.push([a, z, 0.27 - Math.abs(z + 0.12) * 0.15, a * 3 + z * 11]);
    }
  }
  const ear = (side: 1 | -1) => (
    <Ear
      shape="round"
      color={c.belly}
      inner={shade(c.belly, -0.2)}
      size={[0.12, 0.12, 0.05]}
      rotation={[0, side * 0.3, side * -0.6]}
    />
  );
  return (
    <Dressed
      outfit={outfit}
      body={c.coat}
      belly={c.belly}
      legs={shade(c.belly, -0.35)}
      legLength={0.4}
      legWidth={1}
      fur={0.01}
      size={0.85}
      torso={{ width: 1.3, height: 1.15, neck: 0.05, rump: 1.05 }}
      headScale={[0.42, 0.4, 0.46]}
      ears={{ left: ear(-1), right: ear(1) }}
      eyes={{ iris: c.eyes, size: 0.065, spread: 0.18, height: 0.08, lid: c.belly }}
      snout={
        <>
          <Ball color={c.belly} position={[0, -0.06, 0.05]} scale={[0.4, 0.37, 0.45]} />
          <Cone
            color={c.belly}
            position={[0, -0.1, 0.5]}
            scale={[0.15, 0.3, 0.12]}
            rotation={[Math.PI / 2 + 0.15, 0, 0]}
          />
          <Ball color={NOSE} finish="gloss" position={[0, -0.14, 0.66]} scale={[0.045, 0.035, 0.035]} />
        </>
      }
      headExtras={
        // les piquants commencent sur le front
        <>
          {[-0.2, 0, 0.2].map((x) => (
            <Cone
              key={x}
              color={c.coat}
              position={[x, 0.32, -0.05]}
              scale={[0.06, 0.2, 0.06]}
              rotation={[-0.9, 0, -x]}
            />
          ))}
        </>
      }
      bodyExtras={
        <>
          {spines.map(([a, z, r, seed]) => {
            const y = Math.cos(a) * r;
            const x = Math.sin(a) * r * 1.1;
            return (
              <group key={`${a}${z}`} position={[x, y, z]} rotation={[-0.9 + Math.sin(seed * 7) * 0.12, 0, -a]}>
                <Cone color={c.coat} position={[0, 0.08, 0]} scale={[0.04, 0.2, 0.04]} />
                <Cone color={c.accent} position={[0, 0.16, 0]} scale={[0.017, 0.06, 0.017]} />
              </group>
            );
          })}
        </>
      }
      tail={<Stub color={c.tail} size={0.03} />}
    />
  );
}

/** Bébé tigre : orange à rayures noires, ventre et joues blancs, grosses pattes. */
function Tigre({ outfit, look }: CreatureProps) {
  const c = petColors('tigre', look);
  const stripe = c.accent;
  const ear = (side: 1 | -1) => (
    <Ear
      shape="round"
      color={c.coat}
      inner={c.belly}
      tip={stripe}
      size={[0.26, 0.26, 0.1]}
      rotation={[-0.1, side * 0.25, side * -0.3]}
    />
  );
  const bands = [-0.42, -0.28, -0.14, 0, 0.14];
  return (
    <Dressed
      outfit={outfit}
      body={c.coat}
      belly={c.belly}
      paws={c.belly}
      legLength={0.9}
      legWidth={1.6}
      size={1.1}
      torso={{ width: 1.1, height: 1.05 }}
      headScale={[0.54, 0.46, 0.46]}
      ears={{ left: ear(-1), right: ear(1) }}
      eyes={{ iris: c.eyes, size: 0.075, spread: 0.19, height: 0.08 }}
      snout={
        <>
          {[-1, 1].map((s) => (
            <Ball key={s} color={c.belly} position={[s * 0.08, -0.15, 0.39]} scale={[0.11, 0.085, 0.085]} />
          ))}
          <Ball color={c.belly} position={[0, -0.24, 0.35]} scale={[0.09, 0.05, 0.06]} />
          <Ball color="#D98C8C" finish="gloss" position={[0, -0.09, 0.46]} scale={[0.05, 0.035, 0.03]} />
          <Mouth y={-0.16} z={0.46} />
          <Whiskers length={0.22} />
        </>
      }
      headExtras={
        <>
          {/* rayures du front et des joues, sourcils blancs */}
          {[-0.12, 0, 0.12].map((x) => (
            <Ball
              key={x}
              color={stripe}
              position={[x, 0.3, 0.32]}
              scale={[0.022, 0.09, 0.02]}
              rotation={[0.6, 0, x * 2]}
            />
          ))}
          {[-1, 1].map((s) => (
            <group key={s}>
              <Ball color={c.belly} position={[s * 0.18, 0.17, 0.4]} scale={[0.07, 0.035, 0.03]} />
              {[0, 0.09].map((dy) => (
                <Ball
                  key={dy}
                  color={stripe}
                  position={[s * 0.44, -0.02 - dy, 0.14]}
                  scale={[0.02, 0.035, 0.1]}
                  rotation={[0, s * 0.9, s * 0.3]}
                />
              ))}
            </group>
          ))}
        </>
      }
      bodyExtras={
        // rayures du dos qui descendent sur les flancs
        <>
          {bands.map((z) =>
            [-1, 1].map((s) => (
              <Ball
                key={`${z}${s}`}
                color={stripe}
                position={[s * 0.15, 0.17, z]}
                scale={[0.03, 0.16, 0.035]}
                rotation={[0, 0, s * 0.85]}
              />
            )),
          )}
        </>
      }
      tail={
        <FurTail
          id={`tigre-${c.tail}-${stripe}`}
          baseColor={c.tail}
          points={[
            [0, 0, 0],
            [0, -0.08, -0.2],
            [0, -0.05, -0.42],
            [0, 0.08, -0.58],
          ]}
          radius={(u) => 0.06 - u * 0.012}
          colorAt={(u) => (u > 0.85 || Math.floor(u * 9) % 2 === 1 ? stripe : c.tail)}
          fur={0.02}
        />
      }
    />
  );
}

/** Souris grise : toute petite, grandes oreilles rondes roses, museau pointu, longue queue fine. */
function Souris({ outfit, look }: CreatureProps) {
  const c = petColors('souris', look);
  const ear = (side: 1 | -1) => (
    <Ear
      shape="round"
      color={c.coat}
      inner={c.accent}
      size={[0.34, 0.34, 0.06]}
      position={[-side * 0.02, -0.06, -0.04]}
      rotation={[-0.1, side * 0.35, side * -0.4]}
    />
  );
  return (
    <Dressed
      outfit={outfit}
      body={c.coat}
      belly={c.belly}
      paws={c.accent}
      legLength={0.48}
      legWidth={0.9}
      fur={0.022}
      size={0.72}
      torso={{ width: 1.05, height: 1.05, neck: 0.25, rump: 1.15 }}
      headScale={[0.44, 0.4, 0.46]}
      ears={{ left: ear(-1), right: ear(1) }}
      eyes={{ iris: c.eyes, size: 0.075, spread: 0.2, height: 0.08 }}
      snout={
        <>
          <Cone
            color={c.coat}
            position={[0, -0.08, 0.45]}
            scale={[0.15, 0.3, 0.13]}
            rotation={[Math.PI / 2 + 0.1, 0, 0]}
          />
          <Ball color={c.belly} position={[0, -0.16, 0.42]} scale={[0.1, 0.05, 0.12]} />
          <Ball color="#E58C9A" finish="gloss" position={[0, -0.1, 0.61]} scale={[0.04, 0.03, 0.03]} />
          <Whiskers y={-0.1} z={0.52} length={0.2} spread={0.05} />
        </>
      }
      tail={
        <FurTail
          id={`souris-${c.tail}`}
          baseColor={c.tail}
          points={[
            [0, -0.05, 0],
            [0, -0.12, -0.25],
            [0.08, -0.14, -0.5],
            [0.2, -0.12, -0.7],
            [0.3, -0.06, -0.82],
          ]}
          radius={(u) => 0.022 - u * 0.012}
          colorAt={() => c.tail}
          fur={0}
        />
      }
    />
  );
}

/** Bébé dinosaure (stégosaure) : peau lisse, plaques orange sur le dos, queue à pointes. */
function Dino({ outfit, look }: CreatureProps) {
  const c = petColors('dino', look);
  const plates = [-0.42, -0.28, -0.12, 0.04, 0.2];
  const tail: [number, number, number][] = [
    [0, 0, 0],
    [0, -0.06, -0.25],
    [0, -0.08, -0.5],
    [0, -0.04, -0.72],
  ];
  return (
    <Dressed
      outfit={outfit}
      body={c.coat}
      belly={c.belly}
      legLength={0.8}
      legWidth={1.75}
      fur={0}
      size={1.05}
      torso={{ width: 1.15, height: 1.15, neck: 0.85, rump: 1.15 }}
      headSize={1.05}
      headScale={[0.44, 0.4, 0.52]}
      eyes={{ iris: c.eyes, size: 0.085, spread: 0.22, height: 0.14, depth: 0.45 }}
      snout={
        <>
          <Ball color={c.coat} position={[0, -0.1, 0.32]} scale={[0.36, 0.26, 0.32]} />
          {[-1, 1].map((s) => (
            <Ball key={s} color={shade(c.coat, -0.35)} position={[s * 0.07, -0.02, 0.62]} scale={[0.02, 0.015, 0.01]} />
          ))}
          {/* grand sourire */}
          <Ball
            color={shade(c.coat, -0.45)}
            position={[0, -0.18, 0.58]}
            scale={[0.17, 0.012, 0.02]}
            rotation={[0, 0, 0]}
          />
          <Ball color={c.belly} position={[0, -0.25, 0.4]} scale={[0.25, 0.1, 0.22]} />
        </>
      }
      headExtras={
        // taches sur le crâne
        <>
          {[
            [-0.12, 0.32, 0.12],
            [0.14, 0.3, 0.05],
            [0, 0.36, -0.12],
          ].map(([x, y, z]) => (
            <Ball key={x} color={shade(c.coat, -0.15)} position={[x, y, z]} scale={[0.07, 0.03, 0.06]} />
          ))}
        </>
      }
      bodyExtras={
        <>
          {/* plaques du dos, en double rangée décalée */}
          {plates.map((z, i) => {
            const h = 0.11 + Math.sin(((i + 0.5) / plates.length) * Math.PI) * 0.07;
            return [-1, 1].map((s) => (
              <Cone
                key={`${z}${s}`}
                color={c.accent}
                finish="gloss"
                position={[s * 0.05, 0.24 + h * 0.6, z + s * 0.05]}
                scale={[0.1, h * 1.5, 0.025]}
                rotation={[0, Math.PI / 2, s * 0.25]}
              />
            ));
          })}
          {/* taches */}
          {[
            [-0.17, 0.12, -0.3],
            [0.18, 0.1, -0.05],
            [-0.2, 0.05, 0.12],
            [0.15, 0.16, -0.38],
          ].map(([x, y, z]) => (
            <Ball key={`${x}${z}`} color={shade(c.coat, -0.15)} position={[x, y, z]} scale={[0.05, 0.05, 0.07]} />
          ))}
        </>
      }
      tail={
        <>
          <FurTail
            id={`dino-${c.tail}`}
            baseColor={c.tail}
            points={tail}
            radius={(u) => 0.12 * (1 - u * 0.85)}
            colorAt={() => c.tail}
            fur={0}
          />
          {/* pointes au bout de la queue */}
          {[-1, 1].map((s) => (
            <Cone
              key={s}
              color={c.accent}
              finish="gloss"
              position={[s * 0.06, 0.0, -0.62]}
              scale={[0.025, 0.12, 0.025]}
              rotation={[0.4, 0, -s * 1.1]}
            />
          ))}
        </>
      }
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
  panda: Panda,
  koala: Koala,
  ours: Ours,
  hamster: Hamster,
  cochon: Cochon,
  mouton: Mouton,
  herisson: Herisson,
  tigre: Tigre,
  souris: Souris,
  dino: Dino,
};
