import { ScrollView, Text, View } from 'react-native';

import { Card, Screen } from '@/components/ui';
import { CHUBBY_TIERS, EMOTIONS, FEED_RULES, MOOD_TIERS, TREAT_RULES } from '@/lib/pet';
import { TRAITS } from '@/lib/traits';
import { fonts, makeStyles, spacing } from '@/theme';

const PLAY = [
  { emoji: '🫳', label: 'Caresse', text: 'Glisse le doigt sur lui : il se penche vers ta main, se trémousse, fond de plaisir, lève la patte ou ronronne. Après une longue caresse, il fait parfois une pirouette.' },
  { emoji: '👆', label: 'Petite tape', text: 'Touche-le : il saute de joie.' },
  { emoji: '🌀', label: 'Pirouette', text: 'Double-tape sur lui.' },
  { emoji: '🤗', label: 'Câlin', text: 'Appuie longtemps sur lui.' },
  { emoji: '🐾', label: 'L’appeler', text: 'Touche le sol : il vient vers toi et suit ton doigt.' },
  { emoji: '🍪', label: 'Friandise', text: 'Glisse-la jusqu’à lui. Chacun a sa préférée (entourée) !' },
  { emoji: '🌿', label: 'Sa vie', text: 'Le reste du temps, il se promène, s’assoit, regarde autour de lui et renifle. Aux anges, il court et danse ; malade, il dort.' },
];

function range(i: number, mins: number[], max = 100) {
  const upper = i === 0 ? max : mins[i - 1] - 1;
  return `${Math.ceil(mins[i])}–${upper}`;
}

export default function PetInfoScreen() {
  const styles = useStyles();
  const moodMins = MOOD_TIERS.filter((t) => t.id !== 'malade').map((t) => Math.ceil(t.min));
  const chubbyMins = CHUBBY_TIERS.map((t) => t.min);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card>
          <Text style={styles.section}>Son caractère</Text>
          <Text style={styles.hint}>
            Quand vous le choisissez, il reçoit 2 traits au hasard, pour toujours. Ils changent ce qu’il fait le plus
            souvent, sa vitesse et ses pensées.
          </Text>
          {Object.values(TRAITS).map((trait) => (
            <View key={trait.label} style={styles.tier}>
              <Text style={styles.tierEmoji}>{trait.emoji}</Text>
              <View style={styles.tierText}>
                <Text style={styles.tierLabel}>{trait.label}</Text>
                <Text style={styles.hint}>{trait.text}</Text>
              </View>
            </View>
          ))}
        </Card>

        <Card>
          <Text style={styles.section}>Lui donner à manger</Text>
          <Text style={styles.hint}>
            Sous la scène, l’onglet 🍽️ Nourriture propose 14 aliments avec leur prix. Glisse-en un jusqu’à lui :
            l’or n’est retiré que s’il le mange (s’il n’a plus faim, il refuse et tu ne paies rien). Son plat préféré
            est entouré 💖. Les sucreries le font grossir plus vite.
          </Text>
        </Card>

        <Card>
          <Text style={styles.section}>Ses jauges</Text>
          <Text style={styles.hint}>
            Chaque jauge va de 0 à 100 : rouge = ça ne va pas, orange = moyen, vert = tout va bien.
          </Text>
          {[
            ['❤️', 'Humeur', 'Monte avec vos envois et vos réponses, baisse doucement avec le temps.'],
            ['⚡', 'Énergie', 'Baisse quand vous jouez avec lui, remonte pendant ses siestes.'],
            ['🤗', 'Câlins', 'Pleine juste après une caresse, vide au bout de 6 h sans câlin.'],
            ['🧹', 'Propreté', 'Chaque caca ou pipi oublié la fait baisser : nettoyez-les.'],
            ['🍪', 'Rondeur', 'À l’envers : verte quand il est mince, rouge s’il a trop mangé de friandises.'],
          ].map(([emoji, label, text]) => (
            <View key={label} style={styles.tier}>
              <Text style={styles.tierEmoji}>{emoji}</Text>
              <View style={styles.tierText}>
                <Text style={styles.tierLabel}>{label}</Text>
                <Text style={styles.hint}>{text}</Text>
              </View>
            </View>
          ))}
        </Card>

        <Card>
          <Text style={styles.section}>Son humeur</Text>
          <Text style={styles.hint}>
            Elle va de 0 à 100 et baisse d’environ 1,5 point par heure. Seuls vos vrais échanges la font
            monter.
          </Text>
          {MOOD_TIERS.map((t, i) => (
            <View key={t.id} style={styles.tier}>
              <Text style={styles.tierEmoji}>{t.emoji}</Text>
              <View style={styles.tierText}>
                <Text style={styles.tierLabel}>
                  {t.label} <Text style={styles.range}>{t.id === 'malade' ? '0' : range(i, moodMins)}</Text>
                </Text>
                <Text style={styles.hint}>{t.behavior}</Text>
              </View>
            </View>
          ))}
        </Card>

        <Card>
          <Text style={styles.section}>Ce qui le rend heureux</Text>
          {FEED_RULES.map((r) => (
            <View key={r.label} style={styles.rule}>
              <Text style={styles.ruleText}>
                {r.emoji} {r.label}
              </Text>
              <Text style={styles.points}>+{r.points}</Text>
            </View>
          ))}
        </Card>

        <Card>
          <Text style={styles.section}>Sa rondeur</Text>
          <Text style={styles.hint}>
            Les friandises le font grossir (sans changer son humeur). Il s’affine tout seul d’environ 2 points par
            heure.
          </Text>
          {TREAT_RULES.map((r) => (
            <View key={r.label} style={styles.rule}>
              <Text style={styles.ruleText}>
                {r.emoji} {r.label}
              </Text>
              <Text style={styles.points}>+{r.points}</Text>
            </View>
          ))}
          {CHUBBY_TIERS.map((t, i) => (
            <View key={t.label} style={styles.tierText}>
              <Text style={styles.tierLabel}>
                {t.label} <Text style={styles.range}>{range(i, chubbyMins)}</Text>
              </Text>
              <Text style={styles.hint}>{t.text}</Text>
            </View>
          ))}
        </Card>

        <Card>
          <Text style={styles.section}>Ses émotions</Text>
          <Text style={styles.hint}>
            Elles changent dans la journée et décident de ce qu’il a envie de faire. Il les dit parfois dans une bulle
            💭.
          </Text>
          {Object.entries(EMOTIONS).map(([id, e]) => (
            <View key={id} style={styles.tier}>
              <Text style={styles.tierEmoji}>{e.emoji}</Text>
              <View style={styles.tierText}>
                <Text style={styles.tierLabel}>{e.label}</Text>
                <Text style={styles.hint}>{e.text}</Text>
              </View>
            </View>
          ))}
        </Card>

        <Card>
          <Text style={styles.section}>Fatigue et siestes</Text>
          <Text style={styles.hint}>
            Éveillé, il se fatigue doucement (et plus vite quand on joue avec lui : tapes, pirouettes, l’appeler).
            Fatigué, il bâille et traîne. Épuisé — ou la nuit — il va dormir dans son panier et récupère. Vous le
            voyez dormir tous les deux.
          </Text>
          <View style={styles.tier}>
            <Text style={styles.tierEmoji}>💤</Text>
            <View style={styles.tierText}>
              <Text style={styles.tierLabel}>Pendant la sieste</Text>
              <Text style={styles.hint}>Une caresse le fait ronronner sans le réveiller ; une tape le réveille.</Text>
            </View>
          </View>
        </Card>

        <Card>
          <Text style={styles.section}>Caca, pipi et ménage</Text>
          <Text style={styles.hint}>
            Il fait caca toutes les 6 h environ (ou après 3 friandises) et pipi toutes les 4 h, quand l’un de vous le
            regarde. Les traces restent pour vous deux tant que personne ne nettoie, et ça le gêne.
          </Text>
          <View style={styles.tier}>
            <Text style={styles.tierEmoji}>🛍️</Text>
            <View style={styles.tierText}>
              <Text style={styles.tierLabel}>Le caca</Text>
              <Text style={styles.hint}>Glisse un sac dessus, puis jette le sac plein dans la poubelle 🗑️.</Text>
            </View>
          </View>
          <View style={styles.tier}>
            <Text style={styles.tierEmoji}>🧹</Text>
            <View style={styles.tierText}>
              <Text style={styles.tierLabel}>Le pipi</Text>
              <Text style={styles.hint}>Glisse le balai sur la flaque.</Text>
            </View>
          </View>
        </Card>

        <Card>
          <Text style={styles.section}>Défis, or et boutique</Text>
          {[
            ['🎯', 'Défis du jour', 'Chacun a ses 3 défis (les mêmes pour vous deux). Les 3 réussis = journée parfaite 🌟 : +50 🪙 de bonus.'],
            ['🏅', 'Succès', 'Chacun les siens : des étapes à vie (100 mots, 30 questions à deux…), chacune avec sa récompense.'],
            ['🪙', 'L’or', 'Un pot commun : toutes vos récompenses y vont. Touchez « +🪙 » pour récupérer la vôtre.'],
            ['🛍️', 'Boutique', 'Chapeaux, colliers, lunettes, paniers, lieux et déco : ce que vous achetez est à vous deux.'],
          ].map(([emoji, label, text]) => (
            <View key={label} style={styles.tier}>
              <Text style={styles.tierEmoji}>{emoji}</Text>
              <View style={styles.tierText}>
                <Text style={styles.tierLabel}>{label}</Text>
                <Text style={styles.hint}>{text}</Text>
              </View>
            </View>
          ))}
        </Card>

        <Card>
          <Text style={styles.section}>Jouer avec lui</Text>
          {PLAY.map((p) => (
            <View key={p.label} style={styles.tier}>
              <Text style={styles.tierEmoji}>{p.emoji}</Text>
              <View style={styles.tierText}>
                <Text style={styles.tierLabel}>{p.label}</Text>
                <Text style={styles.hint}>{p.text}</Text>
              </View>
            </View>
          ))}
        </Card>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  scroll: { gap: spacing.md, paddingBottom: spacing.lg },
  section: { fontFamily: fonts.extraBold, fontSize: 18, color: colors.ink },
  hint: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  tier: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  tierEmoji: { fontSize: 24, width: 32, textAlign: 'center' },
  tierText: { flex: 1, gap: 2 },
  tierLabel: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  range: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkSoft },
  rule: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ruleText: { fontFamily: fonts.regular, fontSize: 15, color: colors.ink, flex: 1 },
  points: { fontFamily: fonts.bold, fontSize: 15, color: colors.sage },
}));
