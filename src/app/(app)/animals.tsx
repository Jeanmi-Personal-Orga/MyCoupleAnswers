import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { createPetControls, PetScene } from '@/components/pet3d/pet-scene';
import { Screen } from '@/components/ui';
import { usePet } from '@/hooks/use-pet';
import { useAuth } from '@/lib/auth';
import { SPECIES, type PetSpecies } from '@/lib/pet';
import { fonts, makeStyles, radius, spacing } from '@/theme';

/** Petit portrait de chaque espèce. */
const ABOUT: Record<PetSpecies, string> = {
  chat: 'Câlin et un peu fier. Il ronronne dès qu’on le caresse et adore les siestes au soleil.',
  renard: 'Malin et joueur, avec sa grande queue touffue au bout blanc. Il fait des pirouettes de joie.',
  lapin: 'Tout doux et gourmand. Ses longues oreilles bougent dès qu’il entend votre voix.',
  panda_roux: 'Curieux et paresseux à la fois, avec son masque blanc et sa queue à anneaux.',
  chien: 'Fidèle et toujours content de vous voir : il remue la queue au moindre mot.',
  axolotl: 'Un petit être rose et rêveur aux branchies en plumeau. Il sourit tout le temps.',
  panda: 'Tout rond et tout calme : il mâchouille du bambou et fait des roulades maladroites.',
  koala: 'Un gros dormeur tout doux aux oreilles en pompon. Il adore les câlins (et l’eucalyptus).',
  ours: 'Un ourson pataud et gourmand de miel, qui se dresse sur ses pattes pour dire bonjour.',
  hamster: 'Une petite boule de poils qui remplit ses joues de graines et trottine partout.',
  cochon: 'Rose, rigolo et très malin. Il remue son petit groin et sa queue en tire-bouchon.',
  mouton: 'Une boule de laine toute douce qui bêle pour un rien et sautille de joie.',
  herisson: 'Timide sous ses piquants : il se roule en boule, puis renifle partout avec son museau pointu.',
  tigre: 'Un bébé tigre rayé, joueur comme un chaton, qui fait des « roaar » tout mignons.',
  souris: 'Minuscule et curieuse, avec ses grandes oreilles rondes et sa longue queue rose.',
  dino: 'Un bébé dinosaure à plaques sur le dos : il tape des pattes et pousse des « rawr » ravis.',
};

/** Galerie des compagnons en 3D (on fait défiler avec ◀ ▶). */
export default function AnimalsScreen() {
  const styles = useStyles();
  const { profile } = useAuth();
  const { pet, look } = usePet(profile?.couple_id);
  const { start } = useLocalSearchParams<{ start?: string }>();
  const controlsRef = useRef(createPetControls());
  // début du glissé du doigt sur l'aperçu (pour passer à l'animal suivant / précédent)
  const swipeStartRef = useRef(0);
  const firstIndex = Math.max(
    0,
    SPECIES.findIndex((s) => s.id === (start ?? pet?.species)),
  );
  const [index, setIndex] = useState<number | null>(null);
  const current = SPECIES[index ?? firstIndex];
  const isOurs = pet?.species === current.id;

  function go(step: number) {
    setIndex(((index ?? firstIndex) + step + SPECIES.length) % SPECIES.length);
  }

  return (
    <Screen style={styles.screen}>
      <View
        style={styles.preview}
        // capture : le glissé est pour la galerie, pas pour caresser l’animal
        onStartShouldSetResponderCapture={() => true}
        onResponderGrant={(e) => {
          swipeStartRef.current = e.nativeEvent.pageX;
        }}
        onResponderRelease={(e) => {
          const dx = e.nativeEvent.pageX - swipeStartRef.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }}>
        <PetScene
          // une scène neuve par espèce (il se pose au centre en arrivant)
          key={current.id}
          species={current.id}
          mood="content"
          emotion="joueur"
          chubby={0}
          messes={[]}
          needs={{ caca: false, pipi: false }}
          onRelieve={() => {}}
          sleeping={false}
          look={isOurs ? look : undefined}
          controlsRef={controlsRef}
        />
      </View>

      <View style={styles.nav}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Précédent"
          onPress={() => go(-1)}
          style={styles.arrow}>
          <Text style={styles.arrowText}>◀</Text>
        </Pressable>
        <View style={styles.title}>
          <Text style={styles.name}>
            {current.emoji} {current.label}
          </Text>
          <Text style={styles.count}>
            {(index ?? firstIndex) + 1} / {SPECIES.length}
            {isOurs ? ' · le vôtre 💛' : ''}
          </Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Suivant" onPress={() => go(1)} style={styles.arrow}>
          <Text style={styles.arrowText}>▶</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.about}>{ABOUT[current.id]}</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.dotsRow}
        contentContainerStyle={styles.dots}>
        {SPECIES.map((s, i) => (
          <Pressable
            key={s.id}
            accessibilityRole="button"
            accessibilityLabel={s.label}
            onPress={() => setIndex(i)}
            hitSlop={6}
            style={[styles.dot, i === (index ?? firstIndex) && styles.dotOn]}>
            <Text style={styles.dotEmoji}>{s.emoji}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <Text style={styles.hint}>Glisse le doigt sur l’animal ou sur la rangée pour tous les voir</Text>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { gap: spacing.md, paddingTop: spacing.sm },
  preview: { height: 320, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.creamDark },
  nav: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  arrow: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: { fontSize: 18, color: colors.terracotta },
  title: { flex: 1, alignItems: 'center' },
  name: { fontFamily: fonts.extraBold, fontSize: 24, color: colors.ink },
  count: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md },
  about: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.ink, textAlign: 'center' },
  dotsRow: { flexGrow: 0 },
  dots: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: 2 },
  hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.inkSoft, textAlign: 'center' },
  dot: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.card,
  },
  dotOn: { borderColor: colors.terracotta },
  dotEmoji: { fontSize: 22 },
}));
