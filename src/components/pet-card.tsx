import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { moodText, speciesInfo, type PetStatus } from '@/lib/pet';
import { colors, fonts, radius, spacing } from '@/theme';

export function PetCard({ pet }: { pet: PetStatus }) {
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
        <GaugeBar value={pet.gauge} sick={pet.state === 'malade'} />
        <Text style={styles.sub} numberOfLines={2}>
          {moodText(pet, petName)}
        </Text>
      </View>
    </Pressable>
  );
}

export function PetAvatar({ emoji, sick, size }: { emoji: string; sick: boolean; size: number }) {
  return (
    <View>
      <Text style={{ fontSize: size, opacity: sick ? 0.6 : 1 }}>{emoji}</Text>
      {sick ? <Text style={[styles.sickBadge, { fontSize: size * 0.4 }]}>🤒</Text> : null}
    </View>
  );
}

export function GaugeBar({ value, sick }: { value: number; sick: boolean }) {
  const pct = Math.max(0, Math.min(100, value));
  const color = sick || pct < 30 ? colors.terracotta : colors.sage;
  return (
    <View
      style={styles.gauge}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}>
      <View style={[styles.gaugeFill, { width: `${pct}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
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
  gauge: { height: 10, borderRadius: radius.pill, backgroundColor: colors.creamDark, overflow: 'hidden' },
  gaugeFill: { height: '100%', borderRadius: radius.pill },
});
