import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Musics, Photos } from '@/components/chat/history';
import { usePartner } from '@/hooks/use-partner';
import { useAuth } from '@/lib/auth';
import { fonts, makeStyles, radius, spacing } from '@/theme';

type Tab = 'photo' | 'music';

/** Infos de la conversation : l'historique de vos photos et de vos musiques. */
export default function ChatInfoScreen() {
  const styles = useStyles();
  const { profile } = useAuth();
  const coupleId = profile?.couple_id;
  const myId = profile?.id;
  const { partner, partnerName } = usePartner(coupleId, myId);
  const [tab, setTab] = useState<Tab>('photo');

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.name}>
          {partnerName} {partner?.heart ?? ''}
        </Text>
        <Text style={styles.sub}>Tout ce que vous vous êtes envoyé</Text>
      </View>
      <View style={styles.tabs}>
        {(
          [
            ['photo', '📷 Photos'],
            ['music', '🎵 Musiques'],
          ] as const
        ).map(([id, label]) => (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === id }}
            onPress={() => setTab(id)}
            style={[styles.tab, tab === id && styles.tabOn]}>
            <Text style={[styles.tabText, tab === id && styles.tabTextOn]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'photo' ? (
        <Photos coupleId={coupleId} myId={myId} partnerName={partnerName} />
      ) : (
        <Musics coupleId={coupleId} myId={myId} partnerName={partnerName} />
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  header: { alignItems: 'center', paddingTop: spacing.md, gap: 2 },
  name: { fontFamily: fonts.extraBold, fontSize: 22, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft },
  tabs: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md },
  tab: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.pill, backgroundColor: colors.card },
  tabOn: { backgroundColor: colors.terracotta },
  tabText: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  tabTextOn: { color: colors.onAccent },
}));
