import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { currentEmotion, moodText, moodTier, speciesInfo, type Mess, type PetStatus } from '@/lib/pet';
import { fonts, makeStyles, radius, spacing } from '@/theme';

export function PetCard({ pet, messes = [] }: { pet: PetStatus; messes?: Mess[] }) {
  const styles = useStyles();
  const info = speciesInfo(pet.species);

  if (!info) {
    const waiting = pet.my_vote && !pet.partner_vote;
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/pet-choice')}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
        <Text style={styles.choiceEmojis}>🐱 🦊 🐰 🐼 🐶 🦎</Text>
        <Text style={styles.title}>Choisissez votre compagnon 🐾</Text>
        <Text style={styles.sub}>
          {waiting ? 'Ton vote est fait, en attente de ta moitié 🤞' : 'Chacun vote, et il vivra de vos échanges.'}
        </Text>
      </Pressable>
    );
  }

  const petName = pet.name || info.label;
  const emotion = currentEmotion(pet, messes);
  const showEmotion = ['gene', 'colere', 'calin', 'triste'].includes(emotion.id);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/pet')}
      style={({ pressed }) => [styles.card, styles.row, pressed && styles.pressed]}>
      <PetAvatar emoji={info.emoji} sick={pet.state === 'malade'} size={56} />
      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text style={styles.title} numberOfLines={1}>
            {petName}
          </Text>
          {pet.streak > 0 ? <Text style={styles.streak}>⭐ {pet.streak}</Text> : null}
        </View>
        <MoodHearts pet={pet} size={16} />
        <Text style={styles.sub} numberOfLines={2}>
          {showEmotion ? `${emotion.emoji} ${emotion.label}` : moodText(pet, petName)}
        </Text>
      </View>
    </Pressable>
  );
}

export function PetAvatar({ emoji, sick, size }: { emoji: string; sick: boolean; size: number }) {
  const styles = useStyles();
  return (
    <View>
      <Text style={{ fontSize: size, opacity: sick ? 0.6 : 1 }}>{emoji}</Text>
      {sick ? <Text style={[styles.sickBadge, { fontSize: size * 0.4 }]}>🤒</Text> : null}
    </View>
  );
}

/** Humeur en 5 cœurs (un cœur par tranche de 20 points) + l'emoji du palier. */
export function MoodHearts({ pet, size = 18 }: { pet: Pick<PetStatus, 'gauge' | 'state'>; size?: number }) {
  const styles = useStyles();
  const tier = moodTier(pet);
  const full = pet.state === 'malade' ? 0 : Math.ceil(Math.max(0, Math.min(100, pet.gauge)) / 20);
  return (
    <View
      style={styles.hearts}
      accessibilityRole="progressbar"
      accessibilityLabel={`Humeur : ${tier.label}`}
      accessibilityValue={{ min: 0, max: 5, now: full }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Text key={i} style={{ fontSize: size, opacity: i < full ? 1 : 0.35 }}>
          {i < full ? '💛' : '🤍'}
        </Text>
      ))}
      <Text style={{ fontSize: size }}> {tier.emoji}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    shadowColor: colors.ink,
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pressed: { opacity: 0.85 },
  info: { flex: 1, gap: spacing.xs },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  choiceEmojis: { fontSize: 28, letterSpacing: 2 },
  title: { fontFamily: fonts.extraBold, fontSize: 18, color: colors.ink, flexShrink: 1 },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.inkSoft },
  streak: { fontFamily: fonts.bold, fontSize: 15, color: colors.terracotta },
  sickBadge: { position: 'absolute', right: -6, bottom: -4 },
  hearts: { flexDirection: 'row', alignItems: 'center', gap: 2 },
}));
