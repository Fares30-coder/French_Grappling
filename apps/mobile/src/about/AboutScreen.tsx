import { ABOUT_LEAD, ABOUT_SECTIONS } from '@tatamap/shared';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { writeToUs } from '../links';
import { stats, useStatsEnabled } from '../stats';
import { colors, display } from '../theme';
import { Button } from '../ui/Button';

export function AboutScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 32 }]}>
      <Text style={styles.lead}>{ABOUT_LEAD}</Text>
      {ABOUT_SECTIONS.map(({ title, paragraphs }) => (
        <View key={title} style={styles.section}>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {paragraphs.map((p) => (
            <Text key={p} style={styles.text}>
              {p}
            </Text>
          ))}
        </View>
      ))}
      {stats.available && <Privacy />}
      <Button label="Nous contacter" primary onPress={() => writeToUs()} />
    </ScrollView>
  );
}

function Privacy() {
  const enabled = useStatsEnabled();
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.title}>
        Confidentialité
      </Text>
      <Text style={styles.text}>
        Pour améliorer l'app, Tatamap compte les ouvertures, les techniques vues et les animations
        regardées jusqu'au bout. Ton nom, ton adresse e-mail et l'identifiant de ton téléphone ne
        sont jamais envoyés. Les statistiques sont hébergées dans l'Union européenne par PostHog.
      </Text>
      <View style={styles.setting}>
        <Text style={styles.settingLabel}>Statistiques anonymes</Text>
        <Switch
          accessibilityLabel="Statistiques anonymes"
          value={enabled}
          onValueChange={stats.setEnabled}
          trackColor={{ true: colors.brand }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 28 },
  lead: { color: colors.ink, fontSize: 18, lineHeight: 26 },
  section: { gap: 8 },
  title: { color: colors.ink, ...display(28) },
  text: { color: colors.inkMuted, fontSize: 16, lineHeight: 25 },
  setting: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  settingLabel: { color: colors.ink, fontSize: 16, fontWeight: '600' },
});
