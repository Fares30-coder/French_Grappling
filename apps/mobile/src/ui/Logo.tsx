import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, display } from '../theme';

/** The site's mark (a knotted belt) and the name. */
export function Wordmark() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
      <Svg width={26} height={26} viewBox="0 0 32 32" fill={colors.brand}>
        <Path d="M0 6h8.5l3.9 8H0zM19.3 6H32v8h-8.9z" />
        <Path d="M10.4 4h7.1l12.3 25-6.6 2.2z" />
        <Path d="M11.2 16h3.1l2.6 5.2L11 31l-6.4-2.8z" />
      </Svg>
      <Text style={[{ color: colors.ink }, display(24)]}>Tatamap</Text>
    </View>
  );
}
