import { STARTER_POSE } from '@tatamap/shared';
import { describe, expect, it } from 'vitest';
import { frameOf, silhouette } from './silhouette';

const ASPECT = 1.6;

describe('silhouette', () => {
  const pose = STARTER_POSE;
  const framing = frameOf([pose], ASPECT);
  const { viewBox } = framing;
  const shapes = silhouette(pose, framing);
  const [left = 0, top = 0, width = 0, height = 0] = viewBox.split(' ').map(Number);

  it('frames both fighters entirely, at the requested aspect', () => {
    expect(width / height).toBeCloseTo(ASPECT, 1);
    for (const { points, width: w } of shapes) {
      for (const [x, y] of points) {
        expect(x - w / 2).toBeGreaterThanOrEqual(left);
        expect(x + w / 2).toBeLessThanOrEqual(left + width);
        expect(y - w / 2).toBeGreaterThanOrEqual(top);
        expect(y + w / 2).toBeLessThanOrEqual(top + height);
      }
    }
  });

  it('draws the fighter nearest to the camera last', () => {
    const at = (z: number) => ({ position: [0, 60, z] as const, target: [0, 60, 0] as const });
    const apart = {
      ...pose,
      fighters: {
        me: shift(pose.fighters.me, 200),
        opponent: shift(pose.fighters.opponent, -200),
      },
    };
    const last = (z: number) => {
      const { position, target } = at(z);
      const seen = { ...apart, camera: { position: [...position], target: [...target] } };
      return silhouette(seen as typeof pose, frameOf([seen as typeof pose], ASPECT)).at(-1)
        ?.fighter;
    };
    expect(last(900)).toBe('me');
    expect(last(-900)).toBe('opponent');
  });
});

function shift<T extends Record<string, readonly number[]>>(fighter: T, dz: number): T {
  return Object.fromEntries(
    Object.entries(fighter).map(([j, [x = 0, y = 0, z = 0]]) => [j, [x, y, z + dz]]),
  ) as unknown as T;
}
