import { Text, View } from 'react-native';

import type { PetStat } from '@/lib/pet';
import { fonts, makeStyles, radius, spacing, useColors, type Colors } from '@/theme';

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Couleur de la jauge : rouge (0) → orange (0,5) → vert (1), fondue en douceur. */
export function gaugeColor(good: number, colors: Pick<Colors, 'bad' | 'warn' | 'good'>): string {
  const t = Math.max(0, Math.min(1, good));
  const [from, to, k] = t < 0.5 ? [colors.bad, colors.warn, t * 2] : [colors.warn, colors.good, (t - 0.5) * 2];
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  const mix = a.map((v, i) => Math.round(v + (b[i] - v) * k));
  return `rgb(${mix[0]}, ${mix[1]}, ${mix[2]})`;
}

/** Les jauges du compagnon : une ligne par état, avec le chiffre sur 100 et une barre colorée. */
export function StatBars({ stats }: { stats: PetStat[] }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.list}>
      {stats.map((stat) => {
        const color = gaugeColor(stat.good, colors);
        return (
          <View
            key={stat.id}
            style={styles.row}
            accessibilityRole="progressbar"
            accessibilityLabel={`${stat.label} : ${stat.value} sur 100. ${stat.note}`}
            accessibilityValue={{ min: 0, max: 100, now: stat.value }}>
            <View style={styles.head}>
              <Text style={styles.label} numberOfLines={1}>
                {stat.emoji} {stat.label} <Text style={[styles.status, { color }]}>· {stat.status}</Text>
              </Text>
              <Text style={[styles.value, { color }]}>
                {stat.value}
                <Text style={styles.max}>/100</Text>
              </Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${Math.max(3, stat.value)}%`, backgroundColor: color }]} />
            </View>
            <Text style={styles.note}>{stat.note}</Text>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  list: { gap: spacing.sm + 4 },
  row: { gap: 4 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  label: { flex: 1, fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  status: { fontFamily: fonts.bold, fontSize: 14 },
  value: { fontFamily: fonts.extraBold, fontSize: 17 },
  max: { fontFamily: fonts.regular, fontSize: 12, color: colors.inkSoft },
  track: { height: 10, borderRadius: radius.pill, backgroundColor: colors.creamDark, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  note: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: colors.inkSoft },
}));
