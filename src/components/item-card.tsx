import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { getImageUrl, type Item, type MusicInfo } from '@/lib/items';
import { timeAgo } from '@/lib/time';
import { colors, fonts, radius, spacing } from '@/theme';

const EMOJI: Record<Item['type'], string> = { note: '✍️', photo: '📷', music: '🎵' };

export function ItemCard({ item, authorName }: { item: Item; authorName: string }) {
  return (
    <Card>
      <Text style={styles.header}>
        {EMOJI[item.type]} {authorName} · {timeAgo(item.created_at)}
      </Text>
      {item.type === 'note' ? <Text style={styles.note}>{item.text}</Text> : null}
      {item.type === 'photo' && item.image_path ? (
        <Photo path={item.image_path} caption={item.text} />
      ) : null}
      {item.type === 'music' && item.music ? <Music music={item.music as MusicInfo} /> : null}
    </Card>
  );
}

function Photo({ path, caption }: { path: string; caption: string | null }) {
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
        {music.trackViewUrl ? (
          <Text
            style={styles.listen}
            onPress={() => Linking.openURL(`https://song.link/${music.trackViewUrl}`)}>
            Écouter en entier →
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
  listen: { fontFamily: fonts.bold, fontSize: 15, color: colors.sage, marginTop: spacing.xs },
});
