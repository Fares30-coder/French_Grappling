import { StyleSheet, Text } from 'react-native';
import { colors } from '../theme';

export function FightersLegend() {
  return (
    <Text style={styles.text}>
      <Text style={{ color: colors.accentBright, fontWeight: '700' }}>Toi</Text> et{' '}
      <Text style={{ color: colors.opponentBright, fontWeight: '700' }}>ton adversaire</Text>
    </Text>
  );
}

const styles = StyleSheet.create({ text: { color: colors.inkSoft, fontSize: 14 } });
