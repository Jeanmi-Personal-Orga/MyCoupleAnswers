import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { useImageUrl } from '@/hooks/use-image-url';
import type { usePreviewPlayer } from '@/hooks/use-preview-player';
import type { Item, MusicInfo } from '@/lib/items';
import { hourLabel } from '@/lib/time';
import { fonts, makeStyles, radius, spacing } from '@/theme';

type Player = ReturnType<typeof usePreviewPlayer>;

/** Ouvre une photo en grand. */
export function openPhoto(item: Item) {
  if (!item.image_path) return;
  router.push({
    pathname: '/photo-view',
    params: { path: item.image_path, caption: item.text ?? '', at: item.created_at },
  });
}

/** Une bulle de la conversation : mot, photo ou musique ; à droite si c'est moi. */
export function MessageBubble({ item, mine, player }: { item: Item; mine: boolean; player: Player }) {
  const styles = useStyles();
  return (
    <View style={[styles.row, mine ? styles.rowMine : styles.rowTheirs]}>
      {item.type === 'note' ? (
        <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
          <Text style={[styles.text, mine && styles.textMine]}>{item.text}</Text>
          <Text style={[styles.time, mine && styles.timeMine]}>{hourLabel(item.created_at)}</Text>
        </View>
      ) : null}
      {item.type === 'photo' ? <PhotoBubble item={item} mine={mine} /> : null}
      {item.type === 'music' && item.music ? (
        <View style={[styles.bubble, styles.musicBubble, mine ? styles.mine : styles.theirs]}>
          <MusicRow music={item.music as MusicInfo} player={player} light={mine} />
          <Text style={[styles.time, mine && styles.timeMine]}>{hourLabel(item.created_at)}</Text>
        </View>
      ) : null}
    </View>
  );
}

function PhotoBubble({ item, mine }: { item: Item; mine: boolean }) {
  const styles = useStyles();
  const uri = useImageUrl(item.image_path);
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel="Voir la photo en grand"
      onPress={() => openPhoto(item)}
      style={[styles.photoBubble, mine ? styles.mine : styles.theirs]}>
      {uri ? (
        <Image source={{ uri }} style={styles.photo} contentFit="cover" transition={200} />
      ) : (
        <View style={[styles.photo, styles.placeholder]} />
      )}
      {item.text ? <Text style={[styles.caption, mine && styles.textMine]}>{item.text}</Text> : null}
      <Text style={[styles.time, styles.photoTime, mine && styles.timeMine]}>{hourLabel(item.created_at)}</Text>
    </Pressable>
  );
}

/** Ouvre la page « écouter en entier » (YouTube dans l'app + applis de musique). */
export function openFullSong(music: MusicInfo) {
  router.push({
    pathname: '/listen',
    params: { track: music.trackName, artist: music.artistName, apple: music.trackViewUrl ?? '' },
  });
}

/** Morceau : pochette, titre, extrait 30 s et bouton « écouter en entier ». */
export function MusicRow({ music, player, light }: { music: MusicInfo; player: Player; light?: boolean }) {
  const styles = useStyles();
  const playing = player.isPlaying(music.previewUrl);
  return (
    <View style={styles.music}>
      {music.artworkUrl ? (
        <Image source={{ uri: music.artworkUrl }} style={styles.artwork} />
      ) : (
        <View style={[styles.artwork, styles.placeholder]} />
      )}
      <View style={styles.musicText}>
        <Text style={[styles.track, light && styles.textMine]} numberOfLines={2}>
          {music.trackName}
        </Text>
        <Text style={[styles.artist, light && styles.timeMine]} numberOfLines={1}>
          {music.artistName}
        </Text>
        <Text
          accessibilityRole="button"
          style={[styles.listen, light && styles.textMine]}
          onPress={() => {
            player.stop();
            openFullSong(music);
          }}>
          🎧 Écouter en entier →
        </Text>
      </View>
      {music.previewUrl ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={playing ? 'Mettre en pause l’extrait' : 'Écouter l’extrait'}
          onPress={() => player.toggle(music.previewUrl!)}
          hitSlop={10}
          style={styles.play}>
          <Text style={styles.playIcon}>{playing ? '⏸' : '▶️'}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', marginVertical: 3 },
  rowMine: { justifyContent: 'flex-end' },
  rowTheirs: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    gap: 2,
  },
  mine: { backgroundColor: colors.terracotta, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colors.card, borderBottomLeftRadius: 6 },
  text: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 23, color: colors.ink },
  textMine: { color: colors.onAccent },
  time: { fontFamily: fonts.regular, fontSize: 11, color: colors.inkSoft, alignSelf: 'flex-end' },
  timeMine: { color: colors.creamDark },
  photoBubble: { width: 240, borderRadius: radius.md, padding: 4, gap: 4 },
  photo: { width: '100%', aspectRatio: 4 / 5, borderRadius: radius.md - 4 },
  placeholder: { backgroundColor: colors.creamDark },
  caption: { fontFamily: fonts.regular, fontSize: 16, color: colors.ink, paddingHorizontal: spacing.sm },
  photoTime: { paddingHorizontal: spacing.sm, paddingBottom: 2 },
  musicBubble: { width: 290, maxWidth: '85%' },
  music: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  artwork: { width: 56, height: 56, borderRadius: radius.sm },
  musicText: { flex: 1, gap: 1 },
  track: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  artist: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft },
  listen: { fontFamily: fonts.bold, fontSize: 13, color: colors.sage, marginTop: 2 },
  play: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: colors.sageLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: { fontSize: 18 },
}));
