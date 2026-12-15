import { Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { colors } from '../theme';

/** The site's mark (four tatami squares) and the name. */
export function Wordmark() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
      <Svg width={24} height={24} viewBox="0 0 30 30">
        <Rect x={1} y={2} width={12} height={11} rx={2.5} fill={colors.accent} />
        <Rect x={16} y={1} width={12} height={11} rx={2.5} fill={colors.accent} opacity={0.75} />
        <Rect x={2} y={16} width={12} height={11} rx={2.5} fill={colors.accent} opacity={0.55} />
        <Rect x={17} y={15} width={12} height={11} rx={2.5} fill={colors.accent} />
      </Svg>
      <Text style={{ color: colors.ink, fontSize: 20, fontWeight: '800' }}>Tatamap</Text>
    </View>
  );
}
