import { type CurrentPose, interpolatePose, type Step } from '@tatamap/shared';
import { memo, useEffect, useMemo, useState } from 'react';
import Svg, { Circle, Polygon, Polyline } from 'react-native-svg';
import { buildTimeline, sampleTimeline } from '../../../web/src/features/viewer/timeline';
import { colors } from '../theme';
import { type Framing, frameOf, type Shape, silhouette } from './silhouette';

const ASPECT = 16 / 10;
const FRAME_MS = 1000 / 24;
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

function Drawing({ pose, framing }: { pose: CurrentPose; framing: Framing }) {
  const outline = Number(framing.viewBox.split(' ')[2]) / 90;
  return (
    <Svg viewBox={framing.viewBox} style={{ width: '100%', aspectRatio: ASPECT }}>
      {silhouette(pose, framing).flatMap((shape) => [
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
}

export const Thumbnail = memo(function Thumbnail({ pose }: { pose: CurrentPose }) {
  return <Drawing pose={pose} framing={frameOf([pose], ASPECT)} />;
});

/** The whole technique, looping, on the viewer's timeline. */
export function LiveThumbnail({ steps }: { steps: Step[] }) {
  const { timeline, framing } = useMemo(() => {
    const poses = steps.map((s) => s.pose) as [CurrentPose, ...CurrentPose[]]; // schema: min 1
    return { timeline: buildTimeline(steps), framing: frameOf(poses, ASPECT) };
  }, [steps]);
  const [pose, setPose] = useState(steps[0]?.pose);

  useEffect(() => {
    const start = performance.now();
    let shown = -1;
    const timer = setInterval(() => {
      const { stepIndex, nextIndex, t } = sampleTimeline(timeline, performance.now() - start, {
        loop: true,
      });
      const from = steps[stepIndex]?.pose;
      const to = steps[nextIndex]?.pose;
      // Nothing to redraw while a step is held.
      if (!from || !to || (t === 0 && shown === stepIndex)) return;
      shown = t === 0 ? stepIndex : -1;
      setPose(t === 0 ? from : interpolatePose(from, to, t));
    }, FRAME_MS);
    return () => clearInterval(timer);
  }, [steps, timeline]);

  return pose ? <Drawing pose={pose} framing={framing} /> : null;
}
