// Pur (sans réseau) : utilisé aussi par les modèles 3D. Lecture / enregistrement : src/lib/pet.ts.
import type { PetSpecies } from './pet';

/** Prix d'une nouvelle couleur (aligné avec set_pet_look() en SQL) ; revenir à l'origine est gratuit. */
export const LOOK_COLOR_PRICE = 20;

/** Nombre de couleurs nouvelles (payantes) entre l'enregistré et le brouillon. */
export function paidChanges(saved: PetLook, draft: PetLook): number {
  return (Object.keys(draft) as LookPart[]).filter(
    (k) => draft[k] && draft[k]!.toUpperCase() !== saved[k]?.toUpperCase(),
  ).length;
}

/** Parties du compagnon dont on peut changer la couleur. */
export type LookPart = 'coat' | 'belly' | 'tail' | 'accent' | 'eyes';
/** Couleurs choisies (absentes = couleur d'origine de l'espèce). */
export type PetLook = Partial<Record<LookPart, string>>;
export type PetColors = Record<LookPart, string>;

/** Couleurs d'origine de chaque espèce. */
export const DEFAULT_COLORS: Record<PetSpecies, PetColors> = {
  chat: { coat: '#E9A867', belly: '#FFF2E0', tail: '#E9A867', accent: '#C9813F', eyes: '#9BB54A' },
  renard: { coat: '#D9692E', belly: '#FFF3E6', tail: '#D9692E', accent: '#3B2A22', eyes: '#D9A030' },
  lapin: { coat: '#CDB9A3', belly: '#F7F1E9', tail: '#F7F1E9', accent: '#E9A3AE', eyes: '#3A2418' },
  panda_roux: { coat: '#B9502A', belly: '#FBEBD8', tail: '#B9502A', accent: '#33201C', eyes: '#3B2218' },
  chien: { coat: '#D49A55', belly: '#F3DDB8', tail: '#D49A55', accent: '#B67A3C', eyes: '#5A3618' },
  axolotl: { coat: '#F2AFC2', belly: '#FAD3DE', tail: '#F2AFC2', accent: '#DE5A86', eyes: '#1E1416' },
  panda: { coat: '#F4F1EA', belly: '#F4F1EA', tail: '#F4F1EA', accent: '#211D1C', eyes: '#2A1A14' },
  koala: { coat: '#9C9A98', belly: '#EDE8E2', tail: '#9C9A98', accent: '#F3EEE8', eyes: '#2A1A14' },
  ours: { coat: '#8A5A3B', belly: '#C99A6E', tail: '#8A5A3B', accent: '#5A3824', eyes: '#2A1A14' },
  hamster: { coat: '#E2A65C', belly: '#FFF4E6', tail: '#E2A65C', accent: '#F2B8BE', eyes: '#1E1416' },
  cochon: { coat: '#F3B5B9', belly: '#F8CDD0', tail: '#F3B5B9', accent: '#E48C95', eyes: '#3A2418' },
  mouton: { coat: '#FBF7EF', belly: '#FBF7EF', tail: '#FBF7EF', accent: '#3A302C', eyes: '#5A3618' },
  herisson: { coat: '#6E5440', belly: '#F0DCC2', tail: '#6E5440', accent: '#E9D4B8', eyes: '#1E1416' },
  tigre: { coat: '#E98A2E', belly: '#FFF6EA', tail: '#E98A2E', accent: '#241A16', eyes: '#C9A53A' },
  souris: { coat: '#B8AFA8', belly: '#F3EEEA', tail: '#F0B8BE', accent: '#F2B8BE', eyes: '#1E1416' },
  dino: { coat: '#7CC46A', belly: '#E6F0BE', tail: '#7CC46A', accent: '#F29A3E', eyes: '#2A1A14' },
};

/** Ce que veut dire « détails » selon l'espèce (affiché dans l'écran de personnalisation). */
export const ACCENT_LABEL: Record<PetSpecies, string> = {
  chat: 'Rayures',
  renard: 'Pattes et bouts d’oreilles',
  lapin: 'Intérieur des oreilles',
  panda_roux: 'Pattes et ventre',
  chien: 'Oreilles',
  axolotl: 'Branchies',
  panda: 'Taches noires',
  koala: 'Touffes d’oreilles',
  ours: 'Pattes et oreilles',
  hamster: 'Oreilles et joues',
  cochon: 'Groin et oreilles',
  mouton: 'Visage et pattes',
  herisson: 'Bout des piquants',
  tigre: 'Rayures',
  souris: 'Oreilles',
  dino: 'Plaques du dos',
};

export const LOOK_PARTS: { id: LookPart; label: string; emoji: string }[] = [
  { id: 'coat', label: 'Pelage', emoji: '🎨' },
  { id: 'belly', label: 'Ventre et museau', emoji: '🤍' },
  { id: 'tail', label: 'Queue', emoji: '🪶' },
  { id: 'accent', label: 'Détails', emoji: '✨' },
  { id: 'eyes', label: 'Yeux', emoji: '👀' },
];

/** Nuancier du pelage (naturel + pastel + fantaisie). */
export const FUR_SWATCHES = [
  '#FFFFFF',
  '#F7F1E9',
  '#F3DDB8',
  '#E9C38F',
  '#E9A867',
  '#D9692E',
  '#B9502A',
  '#8B5A3C',
  '#5A3B2A',
  '#C9C3BC',
  '#8E8A86',
  '#4A4542',
  '#232020',
  '#F2AFC2',
  '#C9A7F4',
  '#9FD3E6',
  '#A8D5B5',
  '#F6D97A',
  '#E2B43C',
  '#7A5CC9',
];

/** Nuancier des yeux. */
export const EYE_SWATCHES = [
  '#9BB54A',
  '#4C9A5E',
  '#D9A030',
  '#C27A2C',
  '#5A3618',
  '#3A2418',
  '#4F8FD9',
  '#8FC7F0',
  '#7A5CC9',
  '#1E1416',
];

/** Couleurs finales d'un compagnon : celles choisies, sinon celles de son espèce. */
export function petColors(species: PetSpecies, look: PetLook | null | undefined): PetColors {
  return { ...DEFAULT_COLORS[species], ...(look ?? {}) };
}

/** Éclaircit (k > 0) ou assombrit (k < 0) une couleur « #RRGGBB ». */
export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const channel = (v: number) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k));
  const r = channel((n >> 16) & 255);
  const g = channel((n >> 8) & 255);
  const b = channel(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1).toUpperCase()}`;
}
