import { LEVEL_BELTS, type Level } from '@tatamap/shared';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

/** A small belt with its black bar, and its name. `color`: the text and the outline. */
export function Belt({
  level,
  large = false,
  color = colors.inkMuted,
}: {
  level: Level;
  large?: boolean;
  color?: string;
}) {
  const belt = LEVEL_BELTS[level];
  return (
    <View style={styles.row}>
      <View style={[styles.belt, large && styles.beltLarge, { borderColor: color }]}>
        <View style={{ flex: 1, backgroundColor: belt.color }} />
        <View style={{ width: large ? 22 : 16, backgroundColor: '#000' }} />
      </View>
      <Text style={[large ? styles.labelLarge : styles.label, { color }]}>{belt.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  belt: {
    width: 54,
    height: 14,
    borderRadius: 3,
    borderWidth: 1,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  beltLarge: { width: 74, height: 18 },
  label: { fontSize: 14, fontWeight: '500' },
  labelLarge: { fontSize: 16, fontWeight: '700' },
});
