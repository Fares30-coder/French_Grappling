import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

/** Over a viewer: the two fighters' colors, next to the words. */
export function FightersLegend() {
  return (
    <View style={styles.row}>
      <Fighter label="Toi" color={colors.accent} />
      <Fighter label="Ton adversaire" color={colors.opponent} />
    </View>
  );
}

function Fighter({ label, color }: { label: string; color: string }) {
  return (
    <View style={styles.fighter}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 16 },
  fighter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: colors.fieldInk },
  text: { color: colors.fieldInk, fontSize: 14, fontWeight: '700' },
});
