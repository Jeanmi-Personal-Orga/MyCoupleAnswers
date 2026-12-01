import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/ui';
import { usePartner } from '@/hooks/use-partner';
import { usePet } from '@/hooks/use-pet';
import { useAuth } from '@/lib/auth';
import { acceptPetChange, cancelPetChange, requestPetChange, speciesInfo } from '@/lib/pet';
import { supabase } from '@/lib/supabase';
import { fonts, makeStyles, radius, spacing, useColors, useTheme, type ThemeMode } from '@/theme';

const HEARTS = ['💛', '❤️', '🧡', '💚', '💙', '💜', '🩷', '🩵', '🤍', '🤎', '🖤', '💖', '💗', '💕', '💞', '💘', '💝', '🌸', '✨', '🌙'];

const THEMES: { id: ThemeMode; label: string; emoji: string }[] = [
  { id: 'auto', label: 'Automatique', emoji: '📱' },
  { id: 'light', label: 'Clair', emoji: '☀️' },
  { id: 'dark', label: 'Sombre', emoji: '🌙' },
];

/** Réglages : son prénom, son cœur, le surnom de sa moitié, le thème, le code du couple. */
export default function SettingsScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { mode, setMode } = useTheme();
  const { profile, refreshProfile, signOut } = useAuth();
  const { partner, partnerName, inviteCode } = usePartner(profile?.couple_id, profile?.id);
  const { pet, changeRequestedBy, reload: reloadPet } = usePet(profile?.couple_id);
  const petInfo = speciesInfo(pet?.species);
  const petName = pet?.name || petInfo?.label || 'votre compagnon';

  async function runChange(action: () => Promise<void>) {
    try {
      await action();
      await reloadPet();
    } catch (e) {
      const message = (e as { message?: string })?.message ?? '';
      Alert.alert('Oups', message ? message.replace(/'/g, '’') : 'Réessaie dans un instant.');
    }
  }

  function askChange() {
    Alert.alert(
      'Changer d’animal ?',
      `${petName} ne sera plus avec vous. ${partnerName} doit accepter aussi : tu lui envoies la demande ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Demander', onPress: () => runChange(requestPetChange) },
      ],
    );
  }

  function confirmAccept() {
    Alert.alert('Dire au revoir ?', `${petName} va partir et vous choisirez un nouvel animal ensemble.`, [
      { text: 'Pas maintenant', style: 'cancel' },
      { text: 'Accepter', style: 'destructive', onPress: () => runChange(acceptPetChange) },
    ]);
  }
  const [name, setName] = useState<string | null>(null);
  const [nickname, setNickname] = useState<string | null>(null);

  async function save(changes: { display_name?: string | null; heart?: string; partner_nickname?: string | null }) {
    if (!profile) return;
    const { error } = await supabase.from('profiles').update(changes).eq('id', profile.id);
    if (error) {
      console.warn(error);
      Alert.alert('Oups', 'La modification n’a pas pu être enregistrée.');
      return;
    }
    await refreshProfile();
  }

  async function saveName() {
    if (name === null) return;
    const value = name.trim();
    setName(null);
    if (!value || value === profile?.display_name) return;
    await save({ display_name: value.slice(0, 40) });
  }

  async function saveNickname() {
    if (nickname === null) return;
    const value = nickname.trim();
    setNickname(null);
    if (value === (profile?.partner_nickname ?? '')) return;
    await save({ partner_nickname: value ? value.slice(0, 40) : null });
  }

  function confirmSignOut() {
    Alert.alert('Se déconnecter ?', 'Tu pourras te reconnecter avec Apple quand tu veux.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: () => signOut() },
    ]);
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.section}>Toi</Text>
        <Card>
          <Text style={styles.label}>Ton prénom</Text>
          <TextInput
            value={name ?? profile?.display_name ?? ''}
            onChangeText={setName}
            onEndEditing={saveName}
            placeholder="Ton prénom"
            placeholderTextColor={colors.inkSoft}
            maxLength={40}
            returnKeyType="done"
            style={styles.input}
          />
          <Text style={styles.label}>Ton cœur</Text>
          <Text style={styles.hint}>Il s’affiche après ton prénom, pour toi et pour ta moitié.</Text>
          <View style={styles.hearts}>
            {HEARTS.map((heart) => {
              const selected = (profile?.heart ?? '💛') === heart;
              return (
                <Pressable
                  key={heart}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => save({ heart })}
                  style={[styles.heart, selected && styles.heartOn]}>
                  <Text style={styles.heartText}>{heart}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.preview}>
            {profile?.display_name ?? 'Toi'} {profile?.heart ?? '💛'}
          </Text>
        </Card>

        <Text style={styles.section}>Ta moitié</Text>
        <Card>
          <Text style={styles.label}>Son surnom</Text>
          <Text style={styles.hint}>
            Le nom que tu vois partout dans l’app (seulement chez toi).{' '}
            {partner?.display_name ? `Son prénom : ${partner.display_name}.` : ''}
          </Text>
          <TextInput
            value={nickname ?? profile?.partner_nickname ?? ''}
            onChangeText={setNickname}
            onEndEditing={saveNickname}
            placeholder={partner?.display_name ?? 'Mon amour, Chéri·e…'}
            placeholderTextColor={colors.inkSoft}
            maxLength={40}
            returnKeyType="done"
            style={styles.input}
          />
        </Card>

        <Text style={styles.section}>Apparence</Text>
        <View style={styles.themes}>
          {THEMES.map((t) => (
            <Pressable
              key={t.id}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === t.id }}
              onPress={() => setMode(t.id)}
              style={[styles.theme, mode === t.id && styles.themeOn]}>
              <Text style={styles.themeEmoji}>{t.emoji}</Text>
              <Text style={[styles.themeLabel, mode === t.id && styles.themeLabelOn]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.hint}>« Automatique » suit le réglage clair / sombre de ton iPhone.</Text>

        {pet && petInfo ? (
          <>
            <Text style={styles.section}>Votre compagnon</Text>
            <Card>
              {changeRequestedBy === null ? (
                <>
                  <Text style={styles.hint}>
                    Envie d’un autre animal ? Il faut l’accord de vous deux : {petName} ne sera plus avec vous. Vous
                    gardez votre or, vos achats et votre série ; ses couleurs restent gardées si vous reprenez un jour un
                    {` ${petInfo.label.toLowerCase()}`}.
                  </Text>
                  <Pressable accessibilityRole="button" onPress={askChange} style={styles.changeButton}>
                    <Text style={styles.changeText}>{petInfo.emoji} Changer d’animal…</Text>
                  </Pressable>
                </>
              ) : changeRequestedBy === profile?.id ? (
                <>
                  <Text style={styles.label}>⏳ En attente de l’accord de {partnerName}</Text>
                  <Text style={styles.hint}>Tu as demandé à changer d’animal.</Text>
                  <Pressable accessibilityRole="button" onPress={() => runChange(cancelPetChange)} style={styles.changeButton}>
                    <Text style={styles.changeText}>Annuler ma demande</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Text style={styles.label}>💬 {partnerName} aimerait changer d’animal</Text>
                  <Text style={styles.hint}>Si tu acceptes, {petName} ne sera plus avec vous et vous revoterez.</Text>
                  <View style={styles.changeRow}>
                    <Pressable accessibilityRole="button" onPress={confirmAccept} style={[styles.changeButton, styles.grow]}>
                      <Text style={[styles.changeText, styles.danger]}>Accepter</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => runChange(cancelPetChange)}
                      style={[styles.changeButton, styles.grow]}>
                      <Text style={styles.changeText}>Refuser</Text>
                    </Pressable>
                  </View>
                </>
              )}
            </Card>
          </>
        ) : null}

        {inviteCode ? (
          <>
            <Text style={styles.section}>Votre couple</Text>
            <Card>
              <Text style={styles.label}>Code d’invitation</Text>
              <Text style={styles.code} selectable>
                {inviteCode}
              </Text>
            </Card>
          </>
        ) : null}

        <Pressable accessibilityRole="button" onPress={confirmSignOut} style={styles.signOut}>
          <Text style={styles.signOutText}>Se déconnecter</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  flex: { flex: 1, backgroundColor: colors.cream },
  scroll: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xl },
  section: { fontFamily: fonts.extraBold, fontSize: 20, color: colors.ink, marginTop: spacing.md },
  label: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  hint: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.inkSoft },
  input: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.cream,
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.ink,
  },
  hearts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  heart: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
    borderWidth: 2,
    borderColor: colors.cream,
  },
  heartOn: { borderColor: colors.terracotta },
  heartText: { fontSize: 22 },
  preview: { fontFamily: fonts.extraBold, fontSize: 22, color: colors.ink, textAlign: 'center', marginTop: spacing.xs },
  themes: { flexDirection: 'row', gap: spacing.sm },
  theme: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.card,
  },
  themeOn: { borderColor: colors.terracotta },
  themeEmoji: { fontSize: 24 },
  themeLabel: { fontFamily: fonts.bold, fontSize: 14, color: colors.inkSoft },
  themeLabelOn: { color: colors.ink },
  code: { fontFamily: fonts.extraBold, fontSize: 30, letterSpacing: 6, color: colors.terracotta },
  signOut: { alignSelf: 'center', padding: spacing.md, marginTop: spacing.lg },
  grow: { flex: 1 },
  changeRow: { flexDirection: 'row', gap: spacing.sm },
  changeButton: {
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.cream,
  },
  changeText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  danger: { color: colors.danger },
  signOutText: { fontFamily: fonts.bold, fontSize: 16, color: colors.danger },
}));
