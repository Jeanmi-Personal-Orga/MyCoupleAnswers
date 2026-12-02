import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { Screen } from '@/components/ui';
import { fullSongLinks, youtubeSearchUrl } from '@/lib/music';
import { fonts, makeStyles, radius, spacing, useColors } from '@/theme';

/**
 * Écouter un morceau en entier, sans quitter l'app : YouTube s'ouvre ici, déjà sur la bonne recherche
 * (on touche la vidéo et elle se lit en entier). En dessous, on peut aussi l'ouvrir dans son appli de musique.
 */
export default function ListenScreen() {
  const styles = useStyles();
  const colors = useColors();
  const {
    track = '',
    artist = '',
    apple,
  } = useLocalSearchParams<{ track?: string; artist?: string; apple?: string }>();
  const [loading, setLoading] = useState(true);
  const song = { trackName: track, artistName: artist, trackViewUrl: apple };

  return (
    <Screen style={styles.screen}>
      <View>
        <Text style={styles.title} numberOfLines={1}>
          {track}
        </Text>
        <Text style={styles.artist} numberOfLines={1}>
          {artist}
        </Text>
      </View>

      <View style={styles.player}>
        <WebView
          source={{ uri: youtubeSearchUrl(song) }}
          allowsInlineMediaPlayback
          allowsFullscreenVideo
          mediaPlaybackRequiresUserAction={false}
          onLoadEnd={() => setLoading(false)}
          style={styles.web}
        />
        {loading ? (
          <View style={styles.loading} pointerEvents="none">
            <ActivityIndicator color={colors.terracotta} />
          </View>
        ) : null}
      </View>
      <Text style={styles.hint}>Touche la bonne vidéo : elle se lit en entier ici 🎶</Text>

      <Text style={styles.section}>Ou dans ton appli de musique</Text>
      <View style={styles.apps}>
        {fullSongLinks(song).map((app) => (
          <Pressable
            key={app.id}
            accessibilityRole="link"
            accessibilityLabel={`Ouvrir dans ${app.label}`}
            onPress={() => Linking.openURL(app.url).catch(() => {})}
            style={({ pressed }) => [styles.app, pressed && styles.pressed]}>
            <Text style={styles.appEmoji}>{app.emoji}</Text>
            <Text style={styles.appLabel}>{app.label}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { gap: spacing.sm, paddingTop: spacing.sm },
  title: { fontFamily: fonts.extraBold, fontSize: 20, color: colors.ink },
  artist: { fontFamily: fonts.regular, fontSize: 15, color: colors.inkSoft },
  player: { flex: 1, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.card },
  web: { flex: 1, backgroundColor: 'transparent' },
  loading: {
    ...({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const),
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
  section: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, marginTop: spacing.xs },
  apps: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  app: {
    flexGrow: 1,
    flexBasis: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.card,
  },
  pressed: { opacity: 0.7 },
  appEmoji: { fontSize: 18 },
  appLabel: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
}));
