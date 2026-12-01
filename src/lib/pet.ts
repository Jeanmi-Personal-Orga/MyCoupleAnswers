import * as Crypto from 'expo-crypto';

import type { Database } from './database.types';
import type { PetLook } from './pet-look';
import { supabase } from './supabase';

export type PetSpecies = Database['public']['Enums']['pet_species'];
export type PetStatus = Database['public']['Functions']['get_pet']['Returns'][number];
export type TreatKind = Database['public']['Enums']['treat_kind'];
export type Mess = Database['public']['Tables']['pet_messes']['Row'];
export type MessKind = Database['public']['Enums']['mess_kind'];

/** Les compagnons possibles (l'emoji sert d'icône dans les listes). */
export const SPECIES: { id: PetSpecies; emoji: string; label: string }[] = [
  { id: 'chat', emoji: '🐱', label: 'Chat' },
  { id: 'renard', emoji: '🦊', label: 'Renard' },
  { id: 'lapin', emoji: '🐰', label: 'Lapin' },
  { id: 'panda_roux', emoji: '🦝', label: 'Panda roux' },
  { id: 'chien', emoji: '🐶', label: 'Chien' },
  { id: 'axolotl', emoji: '🦎', label: 'Axolotl' },
  { id: 'panda', emoji: '🐼', label: 'Panda' },
  { id: 'koala', emoji: '🐨', label: 'Koala' },
  { id: 'ours', emoji: '🐻', label: 'Ourson' },
  { id: 'hamster', emoji: '🐹', label: 'Hamster' },
  { id: 'cochon', emoji: '🐷', label: 'Cochon' },
  { id: 'mouton', emoji: '🐑', label: 'Mouton' },
  { id: 'herisson', emoji: '🦔', label: 'Hérisson' },
  { id: 'tigre', emoji: '🐯', label: 'Tigre' },
  { id: 'souris', emoji: '🐭', label: 'Souris' },
  { id: 'dino', emoji: '🦖', label: 'Dinosaure' },
];

export function speciesInfo(id: PetSpecies | null | undefined) {
  return SPECIES.find((s) => s.id === id) ?? null;
}

/** Points gagnés par interaction (doit rester aligné avec feed_pet() en SQL). */
export const FEED_RULES = [
  { emoji: '📷', label: 'Une photo', points: 15 },
  { emoji: '✍️', label: 'Un mot', points: 10 },
  { emoji: '🎵', label: 'Un morceau', points: 10 },
  { emoji: '💬', label: 'Une réponse à la question du jour', points: 20 },
  { emoji: '⭐', label: 'Vous deux le même jour (bonus + série)', points: 10 },
];

export async function getPet(): Promise<PetStatus | null> {
  const { data, error } = await supabase.rpc('get_pet');
  if (error) throw error;
  return data?.[0] ?? null;
}

/** Vote pour l'animal. Retourne l'espèce retenue si les deux ont voté, sinon null. */
export async function votePet(choice: PetSpecies): Promise<PetSpecies | null> {
  const { data, error } = await supabase.rpc('vote_pet', { choice });
  if (error) throw error;
  return data ?? null;
}

export async function renamePet(name: string) {
  const { error } = await supabase.rpc('rename_pet', { new_name: name });
  if (error) throw error;
}

/** Prévient quand le compagnon ou les votes changent. Retourne la fonction de désabonnement. */
export function subscribeToPet(coupleId: string, onChange: () => void): () => void {
  const filter = `couple_id=eq.${coupleId}`;
  const channel = supabase
    .channel(`pet:${coupleId}:${Crypto.randomUUID()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pet', filter }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pet_votes', filter }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pet_messes', filter }, onChange)
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

// ---------------------------------------------------------------------------
// Paliers d'humeur (jauge) et de rondeur (friandises) — affichés dans la fiche et l'écran ⓘ.
// ---------------------------------------------------------------------------

export type MoodTier = {
  id: 'anges' | 'content' | 'creux' | 'affame' | 'malade';
  min: number;
  emoji: string;
  label: string;
  behavior: string;
};

/** Du plus haut au plus bas. « malade » : jauge à 0 (ou pas encore soigné). */
export const MOOD_TIERS: MoodTier[] = [
  {
    id: 'anges',
    min: 80,
    emoji: '🥰',
    label: 'Aux anges',
    behavior: 'Il sautille de joie tout seul et remue la queue à toute vitesse.',
  },
  { id: 'content', min: 50, emoji: '😊', label: 'Content', behavior: 'Il respire tranquillement et remue la queue.' },
  {
    id: 'creux',
    min: 30,
    emoji: '🙂',
    label: 'Un petit creux',
    behavior: 'Il est plus calme et regarde un peu vers le sol.',
  },
  {
    id: 'affame',
    min: 0.1,
    emoji: '🥺',
    label: 'Affamé',
    behavior: 'Tête basse, il bouge lentement : envoyez-vous quelque chose !',
  },
  {
    id: 'malade',
    min: 0,
    emoji: '🤒',
    label: 'Malade',
    behavior:
      'Yeux mi-clos, il ne bouge presque plus. Il guérit quand vous vous envoyez chacun quelque chose dans la même heure.',
  },
];

export function moodTier(pet: Pick<PetStatus, 'gauge' | 'state'>): MoodTier {
  if (pet.state === 'malade') return MOOD_TIERS[4];
  return MOOD_TIERS.find((t) => t.id !== 'malade' && pet.gauge >= t.min) ?? MOOD_TIERS[3];
}

export type ChubbyTier = { min: number; label: string; text: string };

export const CHUBBY_TIERS: ChubbyTier[] = [
  {
    min: 85,
    label: 'Trop gourmand !',
    text: 'Il est tout rond… au-delà de 95, il refuse les friandises le temps de digérer.',
  },
  { min: 60, label: 'Tout rond', text: 'Un ventre bien rebondi. Il adore ça, mais doucement sur les sucreries !' },
  { min: 25, label: 'Bien nourri', text: 'Joliment dodu, il a l’air bien.' },
  {
    min: 0,
    label: 'Svelte',
    text: 'Tout fin. Les friandises le font grossir, puis il s’affine tout seul en 2 jours environ.',
  },
];

export function chubbyTier(chubby: number): ChubbyTier {
  return CHUBBY_TIERS.find((t) => chubby >= t.min) ?? CHUBBY_TIERS[3];
}

/** Effet de chaque friandise sur la rondeur (aligné avec give_treat() en SQL). */
export const TREAT_RULES = [
  { emoji: '🍪 🧁', label: 'Sucreries', points: 6 },
  { emoji: '🍓', label: 'Fruits', points: 2 },
  { emoji: '⭐', label: 'Sa friandise préférée', points: 3 },
];

/** Donne une friandise (fait grossir, n'affecte pas l'humeur). */
export async function giveTreat(kind: TreatKind): Promise<{ chubby: number; refused: boolean }> {
  const { data, error } = await supabase.rpc('give_treat', { kind });
  if (error) throw error;
  return data?.[0] ?? { chubby: 0, refused: false };
}

/** Phrase d'humeur affichée sous le compagnon. */
export function moodText(pet: PetStatus, petName: string): string {
  const tier = moodTier(pet);
  switch (tier.id) {
    case 'malade':
      return `${petName} est malade 🤒 Envoyez-vous chacun quelque chose dans la même heure pour le soigner.`;
    case 'affame':
      return `${petName} a faim… envoyez-vous un petit quelque chose 🍪`;
    case 'creux':
      return `${petName} a un petit creux 🙂`;
    case 'anges':
      return `${petName} est aux anges 🥰`;
    default:
      return `${petName} va bien 😊`;
  }
}

// ---------------------------------------------------------------------------
// Besoins : caca, pipi, câlins
// ---------------------------------------------------------------------------

/** Traces pas encore nettoyées. */
export async function fetchMesses(coupleId: string): Promise<Mess[]> {
  const { data, error } = await supabase
    .from('pet_messes')
    .select('*')
    .eq('couple_id', coupleId)
    .is('cleaned_at', null)
    .order('created_at');
  if (error) throw error;
  return data;
}

/** Il fait ses besoins à cet endroit (si c'est le moment, sinon rien). */
export async function relieve(kind: MessKind, x: number, z: number): Promise<Mess | null> {
  const { data, error } = await supabase.rpc('pet_relieve', { kind, at_x: x, at_z: z });
  if (error) throw error;
  return data?.[0] ?? null;
}

export async function cleanMess(id: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('clean_mess', { mess_id: id });
  if (error) throw error;
  return !!data;
}

/** Note un câlin (partagé entre les deux). */
export async function petCuddled() {
  const { error } = await supabase.rpc('pet_cuddled');
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Émotions de la journée
// ---------------------------------------------------------------------------

export type EmotionId =
  | 'malade'
  | 'sieste'
  | 'colere'
  | 'endormi'
  | 'fatigue'
  | 'gene'
  | 'affame'
  | 'triste'
  | 'calin'
  | 'joueur'
  | 'curieux'
  | 'paresseux'
  | 'heureux';

export type Emotion = { id: EmotionId; emoji: string; label: string; text: string; thoughts: string[] };

export const EMOTIONS: Record<EmotionId, Omit<Emotion, 'id'>> = {
  malade: {
    emoji: '🤒',
    label: 'Malade',
    text: 'Il a besoin de vous deux dans la même heure.',
    thoughts: ['💭 Je me sens pas bien…', '💭 Vous deux…'],
  },
  sieste: {
    emoji: '💤',
    label: 'Fait la sieste',
    text: 'Il dort dans son panier et reprend des forces. Une tape le réveille, une caresse le fait ronronner.',
    thoughts: ['💤 Zzz…', '💭 *rêve de friandises*'],
  },
  colere: {
    emoji: '😠',
    label: 'En colère',
    text: 'Le ménage n’est pas fait depuis longtemps, ou on l’a trop embêté. Il boude : caresse-le pour le calmer.',
    thoughts: ['💢 Grrr…', '💭 Hmpf !', '💭 Je boude.'],
  },
  endormi: {
    emoji: '😴',
    label: 'Il a sommeil',
    text: 'C’est la nuit : il dort beaucoup.',
    thoughts: ['💤 Zzz…', '💭 Encore 5 minutes…'],
  },
  fatigue: {
    emoji: '🥱',
    label: 'Fatigué',
    text: 'Il bâille et traîne un peu : bientôt l’heure de la sieste.',
    thoughts: ['💭 *bâille*', '💭 Je ferais bien une petite sieste…'],
  },
  gene: {
    emoji: '🤢',
    label: 'Gêné',
    text: 'Il y a des petits accidents à nettoyer.',
    thoughts: ['💭 Beurk, ça sent…', '💭 Un petit coup de balai ?'],
  },
  affame: {
    emoji: '🥺',
    label: 'Il a faim',
    text: 'Envoyez-vous quelque chose pour le nourrir.',
    thoughts: ['💭 J’ai faim…', '💭 Un petit mot ?'],
  },
  triste: {
    emoji: '😢',
    label: 'Triste',
    text: 'Vous ne vous êtes pas beaucoup parlé ces derniers temps : vos échanges lui manquent.',
    thoughts: ['💭 Vous me manquez…', '💭 Personne ne m’écrit…', '💭 Un petit mot ?'],
  },
  calin: {
    emoji: '🥰',
    label: 'Il réclame des câlins',
    text: 'Pas de caresse depuis un moment : il vient vers toi.',
    thoughts: ['💭 Un câlin ?', '💭 Caresse-moi !'],
  },
  joueur: {
    emoji: '🤸',
    label: 'Joueur',
    text: 'Humeur du jour : il court et danse partout.',
    thoughts: ['💭 On joue ?', '💭 Attrape-moi !'],
  },
  curieux: {
    emoji: '🔍',
    label: 'Curieux',
    text: 'Humeur du jour : il renifle et observe tout.',
    thoughts: ['💭 Qu’est-ce que c’est ?', '💭 Ça sent bon par ici…'],
  },
  paresseux: {
    emoji: '🦥',
    label: 'Paresseux',
    text: 'Humeur du jour : il traîne et fait la sieste.',
    thoughts: ['💭 Pas envie de bouger…', '💭 Une petite sieste ?'],
  },
  heureux: {
    emoji: '😊',
    label: 'Heureux',
    text: 'Tout va bien dans son petit monde.',
    thoughts: ['💭 Je suis bien ici', '💭 ♡'],
  },
};

/** Sans caresse depuis ce temps, il réclame des câlins. */
const CUDDLE_AFTER_MS = 6 * 60 * 60 * 1000;
/** Une trace pas nettoyée depuis ce temps le met en colère. */
const ANGRY_MESS_MS = 8 * 60 * 60 * 1000;
const DAY_PERSONALITIES: EmotionId[] = ['joueur', 'curieux', 'paresseux', 'heureux'];

/** Humeur du jour : la même pour les deux (dépend de la date). */
function personalityOfTheDay(now: Date): EmotionId {
  const day = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  let hash = 0;
  for (const ch of day) hash = (hash * 31 + ch.charCodeAt(0)) % 9973;
  return DAY_PERSONALITIES[hash % DAY_PERSONALITIES.length];
}

/**
 * Émotion du moment, par ordre de priorité.
 * `annoyed` : on vient de trop l'embêter (colère passagère, propre à ce téléphone).
 */
export function currentEmotion(pet: PetStatus, messes: Mess[], now = new Date(), annoyed = false): Emotion {
  const pick = (id: EmotionId): Emotion => ({ id, ...EMOTIONS[id] });
  const hour = now.getHours();
  const oldestMess = Math.min(...messes.map((m) => new Date(m.created_at).getTime()), Infinity);
  if (pet.state === 'malade') return pick('malade');
  if (isNapping(pet, now)) return pick('sieste');
  if (annoyed || now.getTime() - oldestMess > ANGRY_MESS_MS) return pick('colere');
  if (hour >= 22 || hour < 7) return pick('endormi');
  if (pet.tiredness >= TIRED_AT) return pick('fatigue');
  if (messes.length > 0) return pick('gene');
  if (pet.state === 'affame') return pick('affame');
  // Plus de série « vous deux », personne aujourd'hui, et son humeur baisse : vous lui manquez.
  if (pet.streak === 0 && !pet.both_today && pet.gauge < 60) return pick('triste');
  const lastCuddle = pet.last_cuddle_at ? new Date(pet.last_cuddle_at).getTime() : 0;
  if (now.getTime() - lastCuddle > CUDDLE_AFTER_MS) return pick('calin');
  return pick(personalityOfTheDay(now));
}

// ---------------------------------------------------------------------------
// Fatigue et siestes (partagées)
// ---------------------------------------------------------------------------

/** Fatigué dès ce seuil ; il part faire la sieste tout seul dès EXHAUSTED. */
export const TIRED_AT = 60;
export const EXHAUSTED = 85;

export function isNapping(pet: Pick<PetStatus, 'nap_until'>, now = new Date()): boolean {
  return !!pet.nap_until && new Date(pet.nap_until).getTime() > now.getTime();
}

export function energyText(pet: PetStatus): { label: string; text: string } {
  if (isNapping(pet)) {
    const until = new Date(pet.nap_until!).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return { label: 'Fait la sieste 💤', text: `Il dort jusqu’à ${until} environ. Une tape le réveille.` };
  }
  if (pet.tiredness >= 70) return { label: 'Épuisé 😪', text: 'Il ne tient plus debout : il va bientôt se coucher.' };
  if (pet.tiredness >= TIRED_AT) return { label: 'Un peu fatigué 🥱', text: 'Il bâille : la sieste approche.' };
  return { label: 'Plein d’énergie ⚡', text: 'Jouer avec lui le fatigue un peu ; il récupère en dormant.' };
}

/** L'effort des jeux (tapes, pirouettes, l'appeler…) le fatigue. */
export async function petPlay(effort: number) {
  const { error } = await supabase.rpc('pet_play', { effort });
  if (error) throw error;
}

/** Il part faire la sieste (si la base le juge assez fatigué, ou la nuit). */
export async function petNap(): Promise<string | null> {
  const { data, error } = await supabase.rpc('pet_nap');
  if (error) throw error;
  return data ?? null;
}

export async function petWake() {
  const { error } = await supabase.rpc('pet_wake');
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Jauges chiffrées (fiche du compagnon) : 0–100, et à quel point c'est « bien » (0 = rouge, 1 = vert).
// ---------------------------------------------------------------------------

export type PetStat = {
  id: 'humeur' | 'energie' | 'calins' | 'proprete' | 'rondeur';
  emoji: string;
  label: string;
  /** Valeur affichée, 0–100. */
  value: number;
  /** 0 = ça ne va pas (rouge) … 1 = parfait (vert). */
  good: number;
  /** État en un mot, à côté du nom (« Aux anges », « Un peu fatigué »…). */
  status: string;
  /** Petit mot sous la barre. */
  note: string;
};

const clamp100 = (v: number) => Math.round(Math.max(0, Math.min(100, v)));

export function petStats(pet: PetStatus, messes: Mess[], now = new Date()): PetStat[] {
  const mood = pet.state === 'malade' ? 0 : clamp100(pet.gauge);
  const energy = clamp100(100 - pet.tiredness);
  const sinceCuddle = pet.last_cuddle_at ? now.getTime() - new Date(pet.last_cuddle_at).getTime() : Infinity;
  const cuddles = clamp100(100 * (1 - sinceCuddle / CUDDLE_AFTER_MS));
  const clean = clamp100(100 - messes.length * 34);
  const chubby = clamp100(pet.chubby);
  return [
    {
      id: 'humeur',
      emoji: '❤️',
      label: 'Humeur',
      value: mood,
      good: mood / 100,
      status: `${moodTier(pet).label} ${moodTier(pet).emoji}`,
      note: moodTier(pet).behavior,
    },
    {
      id: 'energie',
      emoji: '⚡',
      label: 'Énergie',
      value: energy,
      good: energy / 100,
      status: energyText(pet).label,
      note: energyText(pet).text,
    },
    {
      id: 'calins',
      emoji: '🤗',
      label: 'Câlins',
      value: cuddles,
      good: cuddles / 100,
      status: cuddles >= 50 ? 'Câliné 🥰' : cuddles > 0 ? 'En manque' : 'Réclame des caresses',
      note: cuddles >= 50 ? 'Il se sent aimé' : cuddles > 0 ? 'Un petit câlin bientôt ?' : 'Il réclame des caresses',
    },
    {
      id: 'proprete',
      emoji: '🧹',
      label: 'Propreté',
      value: clean,
      good: clean / 100,
      status: messes.length === 0 ? 'Tout propre ✨' : 'À nettoyer',
      note:
        messes.length === 0 ? 'Tout est propre' : `${messes.length} accident${messes.length > 1 ? 's' : ''} à nettoyer`,
    },
    {
      id: 'rondeur',
      emoji: '🍪',
      label: 'Rondeur',
      value: chubby,
      // la rondeur, c'est l'inverse : vert quand il est mince, rouge quand il a trop mangé
      good: 1 - chubby / 100,
      status: chubbyTier(chubby).label,
      note: chubbyTier(chubby).text,
    },
  ];
}

// ---------------------------------------------------------------------------
// Couleurs du compagnon (partagées)
// ---------------------------------------------------------------------------

/** Couleurs et caractère du compagnon. */
export async function fetchPetExtras(
  coupleId: string,
): Promise<{ look: PetLook; traits: string[]; changeRequestedBy: string | null }> {
  const { data, error } = await supabase
    .from('pet')
    .select('look, traits, change_requested_by')
    .eq('couple_id', coupleId)
    .maybeSingle();
  if (error) throw error;
  return {
    look: (data?.look as PetLook | null) ?? {},
    traits: data?.traits ?? [],
    changeRequestedBy: data?.change_requested_by ?? null,
  };
}

/** Demander à changer d'animal (ta moitié doit accepter). */
export async function requestPetChange() {
  const { error } = await supabase.rpc('request_pet_change');
  if (error) throw error;
}

/** Annuler sa demande, ou refuser celle de sa moitié. */
export async function cancelPetChange() {
  const { error } = await supabase.rpc('cancel_pet_change');
  if (error) throw error;
}

/** Accepter : le compagnon part, on revote (ses couleurs restent gardées pour son espèce). */
export async function acceptPetChange() {
  const { error } = await supabase.rpc('accept_pet_change');
  if (error) throw error;
}

/** Enregistre les couleurs (pour vous deux). */
export async function savePetLook(look: PetLook): Promise<PetLook> {
  const { data, error } = await supabase.rpc('set_pet_look', { new_look: look });
  if (error) throw error;
  return data as PetLook;
}
