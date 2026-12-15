import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';

export type FrameStatsSample = { fps: number; worstMs: number };

/**
 * Measures rendered frames inside a canvas, once a second. Same code in both mobile prototypes.
 * Mount it next to the scene, in the same Suspense: the first frame then has the model in it.
 */
export function FrameStats({
  onFirstFrame,
  onSample,
}: {
  onFirstFrame: () => void;
  onSample: (sample: FrameStatsSample) => void;
}) {
  const s = useRef({ frames: 0, since: 0, last: 0, worst: 0 });
  useFrame(() => {
    const now = performance.now();
    const c = s.current;
    if (c.last === 0) {
      onFirstFrame();
      c.since = now;
    } else {
      c.frames += 1;
      c.worst = Math.max(c.worst, now - c.last);
    }
    c.last = now;
    if (now - c.since >= 1000) {
      onSample({
        fps: Math.round((c.frames * 1000) / (now - c.since)),
        worstMs: Math.round(c.worst),
      });
      c.frames = 0;
      c.since = now;
      c.worst = 0;
    }
  });
  return null;
}
