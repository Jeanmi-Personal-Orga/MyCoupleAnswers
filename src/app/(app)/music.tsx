import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Body, Button, Screen } from '@/components/ui';
import { usePreviewPlayer } from '@/hooks/use-preview-player';
import { useAuth } from '@/lib/auth';
import { sendMusic, type MusicInfo } from '@/lib/items';
import { searchSongs } from '@/lib/music';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

const SEARCH_DELAY_MS = 400;

export default function MusicScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { profile } = useAuth();
  const player = usePreviewPlayer();
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<MusicInfo[]>([]);
  const [searching, setSearching] = useState(false);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<MusicInfo | null>(null);
  const [busy, setBusy] = useState(false);

  // Recherche « à la frappe », avec un petit délai et annulation de la requête précédente.
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      if (term.trim().length < 2) {
        setResults([]);
        return;
      }
      setSearching(true);
      setFailed(false);
      searchSongs(term, controller.signal)
        .then(setResults)
        .catch((e) => {
          if (e.name !== 'AbortError') setFailed(true);
        })
        .finally(() => setSearching(false));
    }, SEARCH_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  function onPick(music: MusicInfo) {
    setSelected(music);
    if (music.previewUrl && !player.isPlaying(music.previewUrl)) player.toggle(music.previewUrl);
  }

  async function onSend() {
    if (!profile?.couple_id || !selected || busy) return;
    setBusy(true);
    try {
      await sendMusic({ coupleId: profile.couple_id, authorId: profile.id, music: selected });
      player.stop();
      router.dismissTo('/chat');
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', 'Le morceau n’a pas pu partir. Vérifie ta connexion et réessaie.');
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex} keyboardVerticalOffset={100}>
      <Screen>
        <TextInput
          value={term}
          onChangeText={setTerm}
          placeholder="Un titre, un artiste…"
          placeholderTextColor={colors.inkSoft}
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={styles.search}
        />

        <FlatList
          data={results}
          keyExtractor={(m) => String(m.trackId ?? `${m.trackName}-${m.artistName}`)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            searching ? (
              <ActivityIndicator color={colors.terracotta} style={styles.loader} />
            ) : failed ? (
              <Body style={styles.center}>La recherche ne répond pas. Réessaie dans un instant.</Body>
            ) : term.trim().length >= 2 ? (
              <Body style={styles.center}>Aucun morceau trouvé 🤔</Body>
            ) : (
              <Body style={styles.center}>Cherche le morceau qui te fait penser à elle 🎵</Body>
            )
          }
          renderItem={({ item }) => (
            <TrackRow
              music={item}
              selected={selected?.trackId === item.trackId}
              playing={player.isPlaying(item.previewUrl)}
              onPress={() => onPick(item)}
              onTogglePreview={item.previewUrl ? () => player.toggle(item.previewUrl!) : undefined}
            />
          )}
        />

        <Button
          label={selected ? `Envoyer « ${selected.trackName} »` : 'Choisis un morceau'}
          onPress={onSend}
          loading={busy}
          disabled={!selected}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

function TrackRow(props: {
  music: MusicInfo;
  selected: boolean;
  playing: boolean;
  onPress: () => void;
  onTogglePreview?: () => void;
}) {
  const styles = useStyles();
  const { music } = props;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: props.selected }}
      onPress={props.onPress}
      style={[styles.row, props.selected && styles.rowSelected]}>
      {music.artworkUrl ? (
        <Image source={{ uri: music.artworkUrl }} style={styles.artwork} />
      ) : (
        <View style={[styles.artwork, styles.artworkPlaceholder]} />
      )}
      <View style={styles.rowText}>
        <Text style={styles.track} numberOfLines={1}>
          {music.trackName}
        </Text>
        <Text style={styles.artist} numberOfLines={1}>
          {music.artistName}
        </Text>
      </View>
      {props.onTogglePreview ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={props.playing ? 'Mettre en pause l’extrait' : 'Écouter l’extrait'}
          onPress={props.onTogglePreview}
          hitSlop={12}
          style={styles.play}>
          <Text style={styles.playIcon}>{props.playing ? '⏸' : '▶️'}</Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  flex: { flex: 1 },
  search: {
    fontFamily: fonts.regular,
    fontSize: 18,
    color: colors.ink,
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  list: { gap: spacing.sm, flexGrow: 1 },
  loader: { marginTop: spacing.xl },
  center: { textAlign: 'center', marginTop: spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  rowSelected: { borderColor: colors.terracotta, backgroundColor: colors.cream },
  artwork: { width: 56, height: 56, borderRadius: radius.sm },
  artworkPlaceholder: { backgroundColor: colors.creamDark },
  rowText: { flex: 1, gap: 2 },
  track: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  artist: { fontFamily: fonts.regular, fontSize: 14, color: colors.inkSoft },
  play: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.sageLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: { fontSize: 18 },
}));
