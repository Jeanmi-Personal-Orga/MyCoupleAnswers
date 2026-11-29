import type { PetSpecies } from '@/lib/pet';

import { Ball, Capsule, Cone, Cylinder, Quadruped } from './parts';

const NOSE = '#3A2A24';
const PINK = '#F2A7B5';

function Chat() {
  const body = '#F2BE87';
  const ear = (side: 1 | -1) => (
    <>
      <Cone color={body} position={[0, 0.1, 0]} scale={[0.18, 0.32, 0.12]} rotation={[0, 0, side * -0.22]} />
      <Cone color={PINK} position={[0, 0.08, 0.04]} scale={[0.1, 0.21, 0.06]} rotation={[0, 0, side * -0.22]} />
    </>
  );
  return (
    <Quadruped
      body={body}
      belly="#FFF4E3"
      ears={{ left: ear(-1), right: ear(1) }}
      snout={
        <>
          <Ball color="#FFF4E3" position={[0, -0.12, 0.4]} scale={[0.15, 0.1, 0.08]} />
          <Ball color={PINK} position={[0, -0.07, 0.48]} scale={[0.04, 0.03, 0.03]} />
          {[-1, 1].map((s) =>
            [-0.12, 0.08].map((tilt) => (
              <Cylinder
                key={`${s}${tilt}`}
                color="#FFFFFF"
                position={[s * 0.26, -0.1 + tilt * 0.2, 0.36]}
                scale={[0.006, 0.18, 0.006]}
                rotation={[0, 0, Math.PI / 2 + s * tilt]}
              />
            )),
          )}
        </>
      }
      headExtras={
        // rayures du front
        [-0.1, 0, 0.1].map((x) => (
          <Ball key={x} color="#D9935A" position={[x, 0.33, 0.28]} scale={[0.025, 0.08, 0.02]} />
        ))
      }
      tail={<Capsule color={body} position={[0, 0.22, -0.08]} scale={[0.07, 0.28, 0.07]} rotation={[-0.5, 0, 0]} />}
    />
  );
}

function Renard() {
  const body = '#E2763A';
  const cream = '#FFF4E6';
  const ear = (side: 1 | -1) => (
    <group rotation={[0, 0, side * -0.18]}>
      <Cone color={body} position={[0, 0.13, 0]} scale={[0.18, 0.4, 0.12]} />
      <Cone color="#FFE3CC" position={[0, 0.1, 0.04]} scale={[0.1, 0.27, 0.06]} />
      <Cone color="#4A3328" position={[0, 0.29, 0]} scale={[0.075, 0.12, 0.06]} />
    </group>
  );
  return (
    <Quadruped
      body={body}
      belly={cream}
      legs="#4A3328"
      ears={{ left: ear(-1), right: ear(1) }}
      snout={
        <>
          <Ball color={cream} position={[-0.17, -0.12, 0.33]} scale={[0.17, 0.14, 0.12]} />
          <Ball color={cream} position={[0.17, -0.12, 0.33]} scale={[0.17, 0.14, 0.12]} />
          <Cone color={cream} position={[0, -0.12, 0.48]} scale={[0.13, 0.22, 0.1]} rotation={[Math.PI / 2, 0, 0]} />
          <Ball color={NOSE} position={[0, -0.12, 0.6]} scale={[0.045, 0.04, 0.04]} />
        </>
      }
      tail={
        <>
          <Ball color={body} position={[0, 0.12, -0.2]} scale={[0.17, 0.17, 0.32]} rotation={[0.6, 0, 0]} />
          <Ball color={cream} position={[0, 0.29, -0.45]} scale={0.12} />
        </>
      }
    />
  );
}

function Lapin() {
  const body = '#F4EEE6';
  const ear = (side: 1 | -1) => (
    <group position={[-side * 0.1, 0.02, 0]} rotation={[-0.1, 0, side * -0.12]}>
      <Capsule color={body} position={[0, 0.3, 0]} scale={[0.08, 0.28, 0.05]} />
      <Capsule color={PINK} position={[0, 0.3, 0.035]} scale={[0.045, 0.22, 0.02]} />
    </group>
  );
  return (
    <Quadruped
      body={body}
      belly="#FFFFFF"
      ears={{ left: ear(-1), right: ear(1) }}
      snout={
        <>
          <Ball color="#FFFFFF" position={[0, -0.12, 0.4]} scale={[0.14, 0.1, 0.08]} />
          <Ball color={PINK} position={[0, -0.07, 0.48]} scale={[0.04, 0.03, 0.03]} />
          <Ball color="#FFFFFF" position={[-0.02, -0.2, 0.45]} scale={[0.02, 0.035, 0.01]} />
          <Ball color="#FFFFFF" position={[0.02, -0.2, 0.45]} scale={[0.02, 0.035, 0.01]} />
        </>
      }
      tail={<Ball color="#FFFFFF" position={[0, 0, 0]} scale={0.13} />}
    />
  );
}

function PandaRoux() {
  const body = '#C4532D';
  const dark = '#3B2420';
  const light = '#FBEBD8';
  const ear = (side: 1 | -1) => (
    <group rotation={[0, 0, side * -0.2]}>
      <Cone color={light} position={[0, 0.05, 0]} scale={[0.16, 0.22, 0.1]} />
      <Cone color={body} position={[0, 0.04, 0.03]} scale={[0.1, 0.15, 0.05]} />
    </group>
  );
  const rings = [0, 1, 2, 3, 4];
  return (
    <Quadruped
      body={body}
      belly={dark}
      legs={dark}
      ears={{ left: ear(-1), right: ear(1) }}
      snout={
        <>
          <Ball color={light} position={[0, -0.13, 0.38]} scale={[0.22, 0.13, 0.11]} />
          <Ball color={NOSE} position={[0, -0.08, 0.49]} scale={[0.045, 0.035, 0.035]} />
        </>
      }
      headExtras={
        <>
          {/* « sourcils » et taches blanches du masque */}
          <Ball color={light} position={[-0.18, 0.18, 0.4]} scale={[0.07, 0.04, 0.03]} />
          <Ball color={light} position={[0.18, 0.18, 0.4]} scale={[0.07, 0.04, 0.03]} />
          <Ball color="#8E3A20" position={[-0.2, -0.04, 0.42]} scale={[0.05, 0.09, 0.02]} rotation={[0, 0, 0.3]} />
          <Ball color="#8E3A20" position={[0.2, -0.04, 0.42]} scale={[0.05, 0.09, 0.02]} rotation={[0, 0, -0.3]} />
        </>
      }
      tail={rings.map((i) => (
        <Ball
          key={i}
          color={i % 2 === 0 ? body : '#EDC9A1'}
          position={[0, 0.05 + i * 0.07, -0.08 - i * 0.1]}
          scale={0.15 - i * 0.012}
        />
      ))}
      face={{ blush: '#E9A07F' }}
    />
  );
}

function Chien() {
  const body = '#D9A066';
  const cream = '#F6E3C5';
  const ear = (side: 1 | -1) => (
    <Ball
      color="#9C6B3E"
      position={[side * 0.17, -0.16, 0]}
      scale={[0.12, 0.25, 0.08]}
      rotation={[0, 0, side * 0.3]}
    />
  );
  return (
    <Quadruped
      body={body}
      belly={cream}
      ears={{ left: ear(-1), right: ear(1) }}
      snout={
        <>
          <Ball color={cream} position={[0, -0.12, 0.4]} scale={[0.18, 0.13, 0.13]} />
          <Ball color={NOSE} position={[0, -0.06, 0.52]} scale={[0.065, 0.045, 0.04]} />
          <Ball color="#EE7D8E" position={[0, -0.22, 0.47]} scale={[0.05, 0.03, 0.04]} />
        </>
      }
      tail={<Capsule color={body} position={[0, 0.14, -0.05]} scale={[0.06, 0.16, 0.06]} rotation={[-0.7, 0, 0]} />}
    />
  );
}

function Axolotl() {
  const body = '#F7B6C8';
  const gill = '#E8638F';
  const gills = (side: 1 | -1) =>
    [0.16, 0.04, -0.08].map((y, i) => (
      <Capsule
        key={y}
        color={gill}
        position={[side * 0.62, y, -0.05]}
        scale={[0.04, 0.13, 0.04]}
        rotation={[0, 0, side * -(0.9 + i * 0.4)]}
      />
    ));
  return (
    <Quadruped
      body={body}
      belly="#FBD3DF"
      headScale={[0.62, 0.42, 0.45]}
      bodyScale={[0.36, 0.3, 0.55]}
      headExtras={
        <>
          {gills(-1)}
          {gills(1)}
          <Ball color="#9C3E5E" position={[0, -0.14, 0.43]} scale={[0.08, 0.015, 0.01]} />
        </>
      }
      tail={
        <>
          <Ball color={body} position={[0, -0.02, -0.22]} scale={[0.09, 0.15, 0.38]} rotation={[0.15, 0, 0]} />
          <Ball color="#F49AB4" position={[0, 0.06, -0.3]} scale={[0.02, 0.2, 0.36]} rotation={[0.15, 0, 0]} />
        </>
      }
      face={{ spread: 0.27, eyeSize: 0.06, depth: 0.42 }}
    />
  );
}

export const CREATURES: Record<PetSpecies, () => React.JSX.Element> = {
  chat: Chat,
  renard: Renard,
  lapin: Lapin,
  panda_roux: PandaRoux,
  chien: Chien,
  axolotl: Axolotl,
};
