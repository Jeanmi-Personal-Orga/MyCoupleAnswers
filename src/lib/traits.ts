// Traits de caractère du compagnon : tirés au hasard (2) quand on le choisit, gardés pour toujours.
// Pur (sans réseau) : utilisé aussi par la scène 3D. Garder la liste alignée avec pet_random_traits() en SQL.

export type TraitId =
  | 'timide'
  | 'intrepide'
  | 'joueur'
  | 'paresseux'
  | 'gourmand'
  | 'calin'
  | 'independant'
  | 'curieux'
  | 'bavard'
  | 'grognon';

export type Trait = {
  emoji: string;
  label: string;
  text: string;
  /** Pensées en plus dans ses bulles. */
  thoughts: string[];
  /** Ce qu'il fait plus (> 1) ou moins (< 1) souvent, par comportement. */
  weights: Record<string, number>;
  /** Vitesse de marche (1 = normale). */
  speed: number;
  /** Fréquence de ses bulles de pensée (1 = normale, 2 = deux fois plus). */
  chatter: number;
};

export const TRAITS: Record<TraitId, Trait> = {
  timide: {
    emoji: '🙈',
    label: 'Timide',
    text: 'Il observe de loin avant de s’approcher, et rougit quand on le caresse.',
    thoughts: ['💭 …', '💭 *se cache un peu*', '💭 Tu me regardes ?'],
    weights: { approach: 0.4, look: 1.8, sit: 1.4, zoomies: 0.5 },
    speed: 0.85,
    chatter: 0.7,
  },
  intrepide: {
    emoji: '🦸',
    label: 'Intrépide',
    text: 'Il fonce partout, court et explore sans peur.',
    thoughts: ['💭 À l’aventure !', '💭 Même pas peur !'],
    weights: { run: 2, zoomies: 1.6, walk: 1.3, sit: 0.6 },
    speed: 1.25,
    chatter: 1,
  },
  joueur: {
    emoji: '🎾',
    label: 'Joueur',
    text: 'Toujours partant pour courir, danser et faire des pirouettes.',
    thoughts: ['💭 On joue ?', '💭 Lance-moi quelque chose !'],
    weights: { zoomies: 2.2, dance: 2, sleep: 0.6 },
    speed: 1.1,
    chatter: 1,
  },
  paresseux: {
    emoji: '🦥',
    label: 'Paresseux',
    text: 'Il adore les siestes et ne se presse jamais.',
    thoughts: ['💭 Encore 5 minutes…', '💭 Trop loin, flemme'],
    weights: { sleep: 2.2, sit: 1.8, zoomies: 0.3, run: 0.5 },
    speed: 0.75,
    chatter: 0.8,
  },
  gourmand: {
    emoji: '🍩',
    label: 'Gourmand',
    text: 'Il pense tout le temps à manger et renifle partout.',
    thoughts: ['💭 J’ai un petit creux…', '💭 Ça sent bon…', '💭 Une friandise ?'],
    weights: { sniff: 2 },
    speed: 1,
    chatter: 1.2,
  },
  calin: {
    emoji: '🫶',
    label: 'Câlin',
    text: 'Il vient souvent vers vous pour réclamer des caresses.',
    thoughts: ['💭 Un câlin ?', '💭 Caresse-moi encore…'],
    weights: { approach: 2.2, attend: 1.6 },
    speed: 1,
    chatter: 1,
  },
  independant: {
    emoji: '😼',
    label: 'Indépendant',
    text: 'Il vit sa vie, vient quand il en a envie.',
    thoughts: ['💭 Je fais ce que je veux', '💭 Plus tard…'],
    weights: { approach: 0.4, walk: 1.4, look: 1.3 },
    speed: 1,
    chatter: 0.7,
  },
  curieux: {
    emoji: '🔍',
    label: 'Curieux',
    text: 'Il renifle, regarde partout et s’intéresse à tout.',
    thoughts: ['💭 C’est quoi ça ?', '💭 Hmm, intéressant…'],
    weights: { sniff: 2, look: 1.8 },
    speed: 1,
    chatter: 1.2,
  },
  bavard: {
    emoji: '💬',
    label: 'Bavard',
    text: 'Il a toujours quelque chose à dire : ses bulles arrivent deux fois plus souvent.',
    thoughts: ['💭 Tu sais quoi ?', '💭 Et alors je disais…', '💭 Raconte-moi ta journée !'],
    weights: {},
    speed: 1,
    chatter: 2,
  },
  grognon: {
    emoji: '😤',
    label: 'Grognon',
    text: 'Un peu ronchon, il boude parfois… mais fond sous les caresses.',
    thoughts: ['💭 Hmpf.', '💭 Laissez-moi…', '💭 Bon… peut-être un câlin'],
    weights: { sulk: 1, sit: 1.3, dance: 0.5 },
    speed: 0.95,
    chatter: 1,
  },
};

export function traitsOf(ids: string[] | null | undefined): Trait[] {
  return (ids ?? []).filter((id): id is TraitId => id in TRAITS).map((id) => TRAITS[id]);
}

/** Applique ses traits aux envies du moment (poids des comportements). */
export function withTraits<B extends string>(wishes: Partial<Record<B, number>>, traits: Trait[]): Partial<Record<B, number>> {
  if (traits.length === 0) return wishes;
  const out: Partial<Record<B, number>> = { ...wishes };
  for (const trait of traits) {
    for (const [behavior, factor] of Object.entries(trait.weights)) {
      const key = behavior as B;
      const base = out[key];
      // un trait peut ajouter un comportement absent (petit poids de départ)
      out[key] = (base ?? (factor > 1 ? 6 : 0)) * factor;
    }
  }
  return out;
}
