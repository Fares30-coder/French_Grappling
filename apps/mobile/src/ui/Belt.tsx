import { LEVEL_BELTS, type Level } from '@tatamap/shared';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function Belt({ level }: { level: Level }) {
  const { label, color } = LEVEL_BELTS[level];
  return (
    <View style={styles.row}>
      <View style={[styles.belt, { backgroundColor: color }]}>
        <View style={styles.bar} />
      </View>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  belt: {
    width: 52,
    height: 12,
    borderRadius: 2,
    overflow: 'hidden',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  bar: { width: 16, backgroundColor: '#000' },
  label: { color: colors.inkMuted, fontSize: 14 },
});
