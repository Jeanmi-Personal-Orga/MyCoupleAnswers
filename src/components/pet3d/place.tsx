import { Ball, Cone, Cylinder, GEO, mat, Ring } from './parts';

/** Couleurs de chaque lieu (fond de la scène et sol). */
export const PLACES: Record<string, { sky: string; ground: string; rim: string }> = {
  salon: { sky: '#FBF5EC', ground: '#EFE2CC', rim: '#E3D2B6' },
  jardin: { sky: '#E6F1DE', ground: '#A9C99A', rim: '#8FB47F' },
  plage: { sky: '#DDEFF6', ground: '#F1DDB0', rim: '#E5CB93' },
  nuit: { sky: '#2D3352', ground: '#4C5480', rim: '#3D4470' },
  noel: { sky: '#EAF1F7', ground: '#FBFDFF', rim: '#DCE7F0' },
};

export function placeColors(id: string) {
  return PLACES[id] ?? PLACES.salon;
}

/** Sol du lieu (tapis, herbe, sable…) et ses petits détails autour. */
export function Ground({ id }: { id: string }) {
  const c = placeColors(id);
  return (
    <>
      <mesh geometry={GEO.disc} material={mat(c.rim)} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} scale={1.32} />
      <mesh geometry={GEO.disc} material={mat(c.ground)} rotation={[-Math.PI / 2, 0, 0]} scale={1.25} />
      {id === 'jardin' ? <GardenBits /> : null}
      {id === 'plage' ? <BeachBits /> : null}
      {id === 'nuit' ? <NightBits /> : null}
      {id === 'noel' ? <SnowBits /> : null}
    </>
  );
}

// Points au bord du sol, répartis autour (évite le centre où il se promène).
function around(n: number, radius: number, offset = 0): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const a = offset + (i / n) * Math.PI * 2;
    return [Math.cos(a) * radius, Math.sin(a) * radius];
  });
}

function GardenBits() {
  const flowers = ['#F4A7C0', '#F6CF4E', '#FFFFFF', '#C9A7F4'];
  return (
    <>
      {around(14, 1.12, 0.2).map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Cone color="#6E9E5E" finish="matte" position={[0, 0.06, 0]} scale={[0.03, 0.12, 0.03]} rotation={[0, 0, 0.2]} />
          <Cone color="#7FAE6A" finish="matte" position={[0.03, 0.05, 0]} scale={[0.025, 0.1, 0.025]} rotation={[0, 0, -0.3]} />
          {i % 2 === 0 ? (
            <Ball color={flowers[i % flowers.length]} finish="matte" position={[0, 0.13, 0]} scale={0.035} />
          ) : null}
        </group>
      ))}
    </>
  );
}

function BeachBits() {
  return (
    <>
      {/* coquillages et étoile de mer */}
      <Ball color="#F7D9CF" finish="matte" position={[0.95, 0.02, 0.45]} scale={[0.07, 0.03, 0.06]} />
      <Ball color="#FBE9E1" finish="matte" position={[-0.9, 0.02, 0.55]} scale={[0.05, 0.025, 0.07]} />
      <group position={[0.75, 0.015, -0.75]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Cone
            key={i}
            color="#E98A5B"
            finish="matte"
            rotation={[Math.PI / 2, 0, (i / 5) * Math.PI * 2]}
            position={[Math.sin((i / 5) * Math.PI * 2) * -0.05, 0, Math.cos((i / 5) * Math.PI * 2) * 0.05]}
            scale={[0.035, 0.1, 0.012]}
          />
        ))}
      </group>
      {/* vaguelettes au fond */}
      {around(5, 1.2, Math.PI * 1.25).slice(0, 3).map(([x, z], i) => (
        <Ball key={i} color="#9FD3E6" finish="gloss" opacity={0.8} position={[x, 0.005, z]} scale={[0.3, 0.01, 0.08]} />
      ))}
    </>
  );
}

function NightBits() {
  return (
    <>
      {/* étoiles et lune dans le fond */}
      {[
        [-1.6, 1.9, -2.5],
        [-0.7, 2.3, -2.5],
        [0.4, 2.1, -2.5],
        [1.3, 2.4, -2.5],
        [1.9, 1.7, -2.5],
        [-2.1, 1.4, -2.5],
        [0.9, 1.6, -2.5],
      ].map((p, i) => (
        <Ball key={i} color="#FFF6C8" finish="gloss" position={p as [number, number, number]} scale={0.03 + (i % 3) * 0.01} />
      ))}
      <Ball color="#FFF1B8" finish="matte" position={[-1.4, 2.2, -2.6]} scale={0.22} />
      {/* lucioles */}
      {around(6, 1.0, 0.5).map(([x, z], i) => (
        <Ball key={i} color="#F6E27A" finish="gloss" position={[x, 0.25 + (i % 3) * 0.12, z]} scale={0.018} />
      ))}
    </>
  );
}

function SnowBits() {
  return (
    <>
      {around(12, 1.15, 0.1).map(([x, z], i) => (
        <Ball key={i} color="#FFFFFF" finish="matte" position={[x, 0.02, z]} scale={[0.12, 0.05, 0.1]} />
      ))}
      {/* cadeaux */}
      {[
        [0.95, -0.55, '#D33A3A'],
        [1.05, -0.3, '#3F7FBF'],
      ].map(([x, z, color], i) => (
        <group key={i} position={[x as number, 0.07, z as number]} rotation={[0, 0.4 * i, 0]}>
          <mesh geometry={GEO.cylinder} material={mat(color as string)} scale={[0.09, 0.14, 0.09]} />
          <Cylinder color="#F6CF4E" finish="matte" scale={[0.092, 0.03, 0.092]} />
          <Ball color="#F6CF4E" finish="matte" position={[0, 0.08, 0]} scale={0.03} />
        </group>
      ))}
    </>
  );
}

/** Son panier, selon le modèle acheté. Le creux est à la hauteur `BED_HEIGHT` de la scène. */
export function BedModel({ id }: { id: string }) {
  switch (id) {
    case 'osier':
      return (
        <>
          <Ball color="#B98A52" finish="matte" position={[0, 0.03, 0]} scale={[0.62, 0.05, 0.48]} />
          <Ring color="#A87A44" finish="matte" position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.58, 0.45, 0.9]} />
          <Ring color="#C79A60" finish="matte" position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.56, 0.43, 0.7]} />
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
      return (
        <>
          <Ball color="#9E2B3A" position={[0, 0.06, 0]} scale={[0.62, 0.09, 0.48]} />
          <Ring color="#E2B43C" finish="gloss" position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.6, 0.46, 0.35]} />
          <Ball color="#C2475A" position={[0, 0.085, 0]} scale={[0.46, 0.05, 0.34]} />
          {[
            [-0.55, -0.4],
            [0.55, -0.4],
            [-0.55, 0.4],
            [0.55, 0.4],
          ].map(([x, z], i) => (
            <Ball key={i} color="#E2B43C" finish="gloss" position={[x, 0.08, z]} scale={0.05} />
          ))}
        </>
      );
    default:
      return (
        <>
          <Ball color="#A9C2A3" finish="matte" position={[0, 0.05, 0]} scale={[0.6, 0.08, 0.46]} />
          <Ball color="#FFF4E3" finish="matte" position={[0, 0.075, 0]} scale={[0.47, 0.05, 0.35]} />
        </>
      );
  }
}

/** Emplacement fixe de chaque décoration (au bord, loin du panier). */
const DECOR_AT: Record<string, [number, number]> = {
  balle: [0.45, 0.8],
  plante: [1.0, -0.35],
  lampe: [-1.1, 0.35],
  bocal: [1.0, 0.35],
  sapin: [0.45, -0.95],
};

export function Decoration({ id }: { id: string }) {
  const at = DECOR_AT[id];
  if (!at) return null;
  return (
    <group position={[at[0], 0, at[1]]}>
      <group scale={id === 'sapin' ? 1.5 : 1}>
        <DecorationModel id={id} />
      </group>
    </group>
  );
}

function DecorationModel({ id }: { id: string }) {
  switch (id) {
    case 'balle':
      return (
        <>
          <Ball color="#E9D84A" position={[0, 0.07, 0]} scale={0.07} />
          <Ring color="#FFFFFF" finish="matte" position={[0, 0.07, 0]} rotation={[0.4, 0, 0.3]} scale={[0.07, 0.07, 0.03]} />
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
          <Cone color="#F08A3A" finish="gloss" position={[-0.03, 0.23, 0]} scale={[0.02, 0.03, 0.01]} rotation={[0, 0, Math.PI / 2]} />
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
            <Ball key={i} color={color as string} finish="gloss" position={[x as number, y as number, z as number]} scale={0.03} />
          ))}
        </>
      );
    default:
      return null;
  }
}
