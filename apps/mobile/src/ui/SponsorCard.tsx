import { StyleSheet, Text, View } from 'react-native';
import { writeToUs } from '../links';
import { colors } from '../theme';
import { Button } from './Button';

/**
 * The site's only ad slot on phones, at the same place in the technique page. The site fills it
 * with AdSense, which apps may not use: "become a sponsor" until AdMob (plan, task 7).
 */
export function SponsorCard() {
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.label}>Sponsorisé</Text>
      <View style={styles.card}>
        <Text style={styles.title}>Ta marque ici</Text>
        <Text style={styles.text}>
          Kimonos, clubs, stages, matériel : montre-toi aux pratiquants francophones de jiu-jitsu.
        </Text>
        <Button label="Devenir sponsor" onPress={() => writeToUs('Sponsoring Tatamap')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.inkFaint, fontSize: 12 },
  card: {
    gap: 12,
    padding: 20,
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
  },
  title: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  text: { color: colors.inkMuted, fontSize: 14, lineHeight: 21 },
});
