import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

/** "Garde fermée ━━● Montée", on the blue mat. Without `to`, a submission. */
export function RouteLine({ from, to }: { from: string; to: string | undefined }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{from}</Text>
      <View style={styles.line} />
      <View style={styles.end} />
      <Text style={styles.label}>{to ?? 'Soumission'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  label: { color: colors.fieldInk, fontSize: 17, fontWeight: '700', flexShrink: 1 },
  line: { flex: 1, height: 3, minWidth: 24, backgroundColor: colors.fieldInk },
  end: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -14,
    backgroundColor: colors.fieldInk,
  },
});
