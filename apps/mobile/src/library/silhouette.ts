import {
  type CurrentJoint,
  type CurrentPose,
  DEFAULT_CAMERA,
  type FighterId,
} from '@tatamap/shared';

type Vec3 = readonly [number, number, number];
export type Shape = {
  key: string;
  fighter: FighterId;
  /** Screen points; a single one is a disc. */
  points: [number, number][];
  /** Closed and filled (torso). */
  closed: boolean;
  width: number;
};
export type Silhouette = { viewBox: string; shapes: Shape[] };

/** Body parts drawn as thick rounded strokes: joints and radius in cm. */
const PARTS: { joints: CurrentJoint[]; radius: number; closed?: boolean }[] = [
  { joints: ['shoulderL', 'shoulderR', 'hipR', 'hipL'], radius: 8, closed: true },
  { joints: ['neck', 'head'], radius: 5 },
  { joints: ['head'], radius: 11 },
  ...(['L', 'R'] as const).flatMap((s): { joints: CurrentJoint[]; radius: number }[] => [
    { joints: [`shoulder${s}`, `elbow${s}`], radius: 5.5 },
    { joints: [`elbow${s}`, `hand${s}`, `handTip${s}`], radius: 4 },
    { joints: [`hip${s}`, `knee${s}`], radius: 8 },
    { joints: [`knee${s}`, `foot${s}`], radius: 5.5 },
    { joints: [`foot${s}`, `toe${s}`], radius: 4 },
  ]),
];

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (a: Vec3): Vec3 => {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};

/**
 * The two fighters seen from the pose's camera, as flat shapes sorted from far to near and framed
 * to `aspect`. Library thumbnails: no WebGL, works offline and for any new technique.
 */
export function silhouette(pose: CurrentPose, aspect: number): Silhouette {
  const camera = pose.camera ?? DEFAULT_CAMERA;
  const forward = normalize(sub(camera.target, camera.position));
  const right = normalize(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const SCALE = 1000;

  const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  const drawn = (['me', 'opponent'] as const).flatMap((fighter) =>
    PARTS.map(({ joints, radius, closed = false }) => {
      const seen = joints.map((joint) => {
        const v = sub(pose.fighters[fighter][joint], camera.position);
        const depth = Math.max(dot(v, forward), 1);
        return { x: (dot(v, right) / depth) * SCALE, y: (-dot(v, up) / depth) * SCALE, depth };
      });
      const depth = seen.reduce((sum, p) => sum + p.depth, 0) / seen.length;
      const r = (radius / depth) * SCALE;
      for (const { x, y } of seen) {
        box.left = Math.min(box.left, x - r);
        box.right = Math.max(box.right, x + r);
        box.top = Math.min(box.top, y - r);
        box.bottom = Math.max(box.bottom, y + r);
      }
      const points = seen.map(({ x, y }): [number, number] => [x, y]);
      const key = `${fighter}-${joints.join('-')}`;
      return { depth, shape: { key, fighter, points, closed, width: 2 * r } };
    }),
  );

  const MARGIN = 1.2;
  const width = Math.max(box.right - box.left, (box.bottom - box.top) * aspect) * MARGIN;
  const height = width / aspect;
  const left = (box.left + box.right - width) / 2;
  const top = (box.top + box.bottom - height) / 2;
  return {
    viewBox: [left, top, width, height].map((n) => n.toFixed(1)).join(' '),
    shapes: drawn.sort((a, b) => b.depth - a.depth).map((d) => d.shape),
  };
}
