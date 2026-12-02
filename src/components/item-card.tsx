import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { usePreviewPlayer } from '@/hooks/use-preview-player';
import { getImageUrl, type Item, type MusicInfo } from '@/lib/items';
import { openFullSong } from '@/components/chat/message-bubble';
import { timeAgo } from '@/lib/time';
import { fonts, makeStyles, radius, spacing } from '@/theme';

const EMOJI: Record<Item['type'], string> = { note: '✍️', photo: '📷', music: '🎵' };

export function ItemCard({ item, authorName }: { item: Item; authorName: string }) {
  const styles = useStyles();
  return (
    <Card>
      <Text style={styles.header}>
        {EMOJI[item.type]} {authorName} · {timeAgo(item.created_at)}
      </Text>
      {item.type === 'note' ? <Text style={styles.note}>{item.text}</Text> : null}
      {item.type === 'photo' && item.image_path ? <Photo path={item.image_path} caption={item.text} /> : null}
      {item.type === 'music' && item.music ? <Music music={item.music as MusicInfo} /> : null}
    </Card>
  );
}

function Photo({ path, caption }: { path: string; caption: string | null }) {
  const styles = useStyles();
  const [uri, setUri] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getImageUrl(path).then((url) => !cancelled && setUri(url));
    return () => {
      cancelled = true;
    };
  }, [path]);

  return (
    <View style={styles.photoWrap}>
      {uri ? (
        <Image source={{ uri }} style={styles.photo} contentFit="cover" transition={200} />
      ) : (
        <View style={[styles.photo, styles.photoPlaceholder]} />
      )}
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
  );
}

function Music({ music }: { music: MusicInfo }) {
  const styles = useStyles();
  const player = usePreviewPlayer();
  const playing = player.isPlaying(music.previewUrl);

  return (
    <View style={styles.music}>
      {music.artworkUrl ? <Image source={{ uri: music.artworkUrl }} style={styles.artwork} /> : null}
      <View style={styles.musicText}>
        <Text style={styles.track} numberOfLines={2}>
          {music.trackName}
        </Text>
        <Text style={styles.artist} numberOfLines={1}>
          {music.artistName}
        </Text>
        <Text
          accessibilityRole="button"
          style={styles.listen}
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
          hitSlop={12}
          style={styles.play}>
          <Text style={styles.playIcon}>{playing ? '⏸' : '▶️'}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  header: { fontFamily: fonts.bold, fontSize: 14, color: colors.terracotta },
  note: { fontFamily: fonts.regular, fontSize: 20, lineHeight: 28, color: colors.ink },
  photoWrap: { gap: spacing.sm },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md },
  photoPlaceholder: { backgroundColor: colors.creamDark },
  caption: { fontFamily: fonts.regular, fontSize: 16, color: colors.ink },
  music: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  artwork: { width: 72, height: 72, borderRadius: radius.sm },
  musicText: { flex: 1, gap: 2 },
  track: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  artist: { fontFamily: fonts.regular, fontSize: 15, color: colors.inkSoft },
  play: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.sageLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: { fontSize: 22 },
  listen: { fontFamily: fonts.bold, fontSize: 15, color: colors.sage, marginTop: spacing.xs },
}));
