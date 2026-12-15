import type { CurrentPose } from '@tatamap/shared';
import { memo } from 'react';
import Svg, { Circle, Polygon, Polyline } from 'react-native-svg';
import { colors } from '../theme';
import { type Shape, silhouette } from './silhouette';

const ASPECT = 16 / 10;
const FILL = { me: colors.accent, opponent: colors.opponent } as const;

/** The same shape drawn twice: a wider dark one behind, so crossing limbs stay readable. */
function Part({ shape, color, width }: { shape: Shape; color: string; width: number }) {
  const [first] = shape.points;
  if (shape.points.length === 1 && first) {
    return <Circle cx={first[0]} cy={first[1]} r={width / 2} fill={color} />;
  }
  const props = {
    points: shape.points.map((p) => p.join(',')).join(' '),
    stroke: color,
    strokeWidth: width,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;
  return shape.closed ? <Polygon {...props} fill={color} /> : <Polyline {...props} fill="none" />;
}

export const Thumbnail = memo(function Thumbnail({ pose }: { pose: CurrentPose }) {
  const { viewBox, shapes } = silhouette(pose, ASPECT);
  const outline = Number(viewBox.split(' ')[2]) / 90;
  return (
    <Svg viewBox={viewBox} style={{ width: '100%', aspectRatio: ASPECT }}>
      {shapes.flatMap((shape) => [
        <Part
          key={`${shape.key}-outline`}
          shape={shape}
          color={colors.thumbnail}
          width={shape.width + outline}
        />,
        <Part key={shape.key} shape={shape} color={FILL[shape.fighter]} width={shape.width} />,
      ])}
    </Svg>
  );
});
