import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { GaugeBar } from '@/components/pet-card';
import { PetPlayground } from '@/components/pet3d/pet-playground';
import { Body, Card, Screen } from '@/components/ui';
import { usePet } from '@/hooks/use-pet';
import { useAuth } from '@/lib/auth';
import { FEED_RULES, moodText, renamePet, speciesInfo } from '@/lib/pet';
import { colors, fonts, radius, spacing } from '@/theme';

export default function PetScreen() {
  const { profile } = useAuth();
  const { pet, loading, reload } = usePet(profile?.couple_id);
  const [name, setName] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const info = speciesInfo(pet?.species);

  // Pas encore d'animal : retour au vote.
  useEffect(() => {
    if (!loading && pet && !info) router.replace('/pet-choice');
  }, [loading, pet, info]);

  async function saveName() {
    if (name === null || name.trim() === (pet?.name ?? '')) return;
    try {
      await renamePet(name);
      await reload();
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', 'Le nom n’a pas pu être enregistré.');
    } finally {
      setName(null);
    }
  }

  if (!pet || !info) {
    return (
      <Screen style={styles.centered}>
        <ActivityIndicator color={colors.terracotta} />
      </Screen>
    );
  }

  const petName = pet.name || info.label;
  const sick = pet.state === 'malade';

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={!playing}>
        <PetPlayground species={info.id} mood={pet.state} onInteractionChange={setPlaying} />
        <View style={styles.hero}>
          <TextInput
            value={name ?? pet.name ?? ''}
            onChangeText={setName}
            onEndEditing={saveName}
            placeholder={`Donne-lui un nom (${info.label})`}
            placeholderTextColor={colors.inkSoft}
            maxLength={30}
            returnKeyType="done"
            style={styles.name}
          />
          <Body style={styles.center}>{moodText(pet, petName)}</Body>
        </View>

        <Card>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Énergie</Text>
            <Text style={styles.statValue}>{Math.round(pet.gauge)} / 100</Text>
          </View>
          <GaugeBar value={pet.gauge} sick={sick} />
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Série « vous deux »</Text>
            <Text style={styles.statValue}>⭐ {pet.streak} jour{pet.streak > 1 ? 's' : ''}</Text>
          </View>
          <Text style={styles.hint}>
            {pet.both_today
              ? 'Vous avez tous les deux donné signe de vie aujourd’hui ✨'
              : 'Envoyez-vous chacun quelque chose aujourd’hui pour gagner une étoile.'}
          </Text>
        </Card>

        <Card>
          <Text style={styles.section}>Comment le nourrir</Text>
          {FEED_RULES.map((r) => (
            <View key={r.label} style={styles.rule}>
              <Text style={styles.ruleText}>
                {r.emoji} {r.label}
              </Text>
              <Text style={styles.points}>+{r.points}</Text>
            </View>
          ))}
          <Text style={styles.hint}>
            Il perd un peu d’énergie chaque heure (vide en 3 jours environ). À zéro, il tombe malade : il
            guérit quand vous vous envoyez chacun quelque chose dans la même heure.
          </Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: { justifyContent: 'center' },
  center: { textAlign: 'center' },
  scroll: { gap: spacing.md, paddingBottom: spacing.lg },
  hero: { alignItems: 'center', gap: spacing.sm },
  name: {
    fontFamily: fonts.extraBold,
    fontSize: 26,
    color: colors.ink,
    textAlign: 'center',
    minWidth: 200,
    paddingVertical: spacing.xs,
    borderBottomWidth: 2,
    borderBottomColor: colors.creamDark,
    borderRadius: radius.sm,
  },
  statRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statLabel: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  statValue: { fontFamily: fonts.bold, fontSize: 15, color: colors.terracotta },
  hint: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  section: { fontFamily: fonts.extraBold, fontSize: 17, color: colors.ink },
  rule: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ruleText: { fontFamily: fonts.regular, fontSize: 15, color: colors.ink, flex: 1 },
  points: { fontFamily: fonts.bold, fontSize: 15, color: colors.sage },
});
