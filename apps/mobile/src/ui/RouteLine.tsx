import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

/** "Garde fermée ━━● Montée": green towards a position, orange towards a submission (no `to`). */
export function RouteLine({ from, to }: { from: string; to: string | undefined }) {
  const backgroundColor = to ? colors.accent : colors.opponent;
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{from}</Text>
      <View style={[styles.line, { backgroundColor }]} />
      <View style={[styles.end, { backgroundColor }]} />
      <Text style={styles.label}>{to ?? 'Soumission'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { color: colors.inkMuted, fontSize: 14 },
  line: { flex: 1, height: 2, minWidth: 24 },
  end: { width: 10, height: 10, borderRadius: 5, marginLeft: -10 },
});
