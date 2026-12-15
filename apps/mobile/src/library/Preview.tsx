import type { TechniqueListItem } from '@tatamap/shared';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../theme';
import { usePreview } from './previews';

/** A technique's two fighters on the mat: the bare mat until the image is drawn. */
export function Preview({ technique }: { technique: TechniqueListItem }) {
  const uri = usePreview(technique);
  return (
    <View style={styles.frame}>
      {uri && <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />}
      {/* The image melts into the text under it, as on the site. */}
      <Svg style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.8" stopColor={colors.field} stopOpacity={0} />
            <Stop offset="1" stopColor={colors.field} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#fade)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ frame: { width: '100%', aspectRatio: 16 / 10 } });
