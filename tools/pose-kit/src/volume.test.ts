import { boneLengths, type CurrentFighterPose, handednessScore, type Vec3 } from '@tatamap/shared';
import { describe, expect, it } from 'vitest';
import { bentNecks } from './analyze';
import {
  buildFighter,
  type FighterSpec,
  makePose,
  STANDARD_LENGTHS,
  translateFighter,
} from './fighter';
import { separateBodies, separateTechnique } from './separate';
import { distance } from './vec';
import {
  bodyCrossings,
  bodyFrame,
  bodyPenetrations,
  maxPenetration,
  transitionCrossings,
  transitionPenetration,
} from './volume';

// Standing, facing +x (left is -z), arms forward and down, feet apart.
const spec: FighterSpec = {
  pelvis: [0, 95, 0],
  torsoDir: [0, 1, 0],
  headDir: [0, 1, 0],
  hands: {
    L: { target: [30, 100, -25], pole: [0, -1, -1] },
    R: { target: [30, 100, 25], pole: [0, -1, 1] },
  },
  feet: {
    L: { target: [5, 8, -15], pole: [1, 0, 0] },
    R: { target: [5, 8, 15], pole: [1, 0, 0] },
  },
};
const me = buildFighter(STANDARD_LENGTHS, spec);
/** The same body turned half a turn to face me, `gap` cm in front (hip to hip). */
const facing = (gap: number): CurrentFighterPose =>
  Object.fromEntries(
    Object.entries(me).map(([j, [x, y, z]]) => [j, [gap - x, y, -z]]),
  ) as CurrentFighterPose;

describe('bodyFrame', () => {
  it('faces where the knees point, left = up x forward', () => {
    const { up, fwd, left } = bodyFrame(me);
    expect(up[1]).toBeCloseTo(1, 1);
    expect(fwd[0]).toBeGreaterThan(0.9);
    expect(left[2]).toBeLessThan(-0.9); // y x x = -z
    expect(handednessScore(me)).toBeGreaterThan(0);
  });
});

describe('bodyPenetrations', () => {
  it('is empty for one body alone and for two bodies apart', () => {
    expect(bodyPenetrations(makePose(me, translateFighter(me, [0, 0, 300])))).toEqual([]);
  });

  it('finds two bodies sunk into each other, deepest first', () => {
    const hits = bodyPenetrations(makePose(me, facing(15)));
    expect(hits.map((h) => h.between)).toContain('me torso x opponent torso');
    for (let i = 1; i < hits.length; i++) {
      expect(hits[i]?.depthCm).toBeLessThanOrEqual(hits[i - 1]?.depthCm ?? 0);
    }
  });

  const armed = (elbowL: Vec3, handL: Vec3): CurrentFighterPose => ({ ...me, elbowL, handL });

  it('flags an upper arm through its own chest', () => {
    const [cx, cy, cz] = me.chest;
    const through = armed([cx, cy + 3, cz + 2], [cx + 30, cy - 10, cz + 10]);
    const hits = bodyPenetrations(makePose(through, translateFighter(me, [0, 0, 300])));
    expect(hits.map((h) => h.between)).toContain('me upperArmL x me trunk');
  });

  it('leaves an arm hanging at the side or crossing in front of the chest', () => {
    const [sx, sy, sz] = me.shoulderL;
    const [cx, cy, cz] = me.chest;
    const hanging = armed([sx, sy - 30, sz], [sx + 5, sy - 62, sz]);
    const crossing = armed([cx + 22, cy, cz - 4], [cx + 15, cy - 5, cz + 25]);
    for (const arm of [hanging, crossing]) {
      const hits = bodyPenetrations(makePose(arm, translateFighter(me, [0, 0, 300])));
      expect(hits.map((h) => h.between)).not.toContain('me upperArmL x me trunk');
    }
  });

  it('flags a forearm through its own head', () => {
    const folded = {
      ...me,
      elbowR: [5, 175, 10],
      handR: [0, 150, 0],
      handTipR: [-2, 143, -2],
    } as CurrentFighterPose;
    const self = bodyPenetrations(makePose(folded, translateFighter(me, [0, 0, 300])));
    expect(self.map((p) => p.between)).toContain('me head x me forearmR');
  });
});

describe('separateBodies', () => {
  it('pushes two sunk bodies apart and keeps bone lengths', () => {
    const pose = makePose(me, facing(15));
    expect(maxPenetration(pose)).toBeGreaterThan(5);
    const out = separateBodies(pose);
    expect(maxPenetration(out)).toBe(0);
    const [before, after] = [boneLengths(pose.fighters.me), boneLengths(out.fighters.me)];
    for (const key of Object.keys(before) as Array<keyof typeof before>) {
      expect(Math.abs(after[key] - before[key])).toBeLessThan(0.5);
    }
    expect(distance(out.fighters.opponent.neck, out.fighters.opponent.head)).toBeCloseTo(
      distance(pose.fighters.opponent.neck, pose.fighters.opponent.head),
      0,
    );
  });

  it('leaves a clean pose as it is and never moves a joint further than the cap', () => {
    const clean = makePose(me, translateFighter(me, [0, 0, 300]));
    expect(separateBodies(clean).fighters).toEqual(clean.fighters);
    const out = separateBodies(makePose(me, facing(5)), { maxMoveCm: 4 });
    expect(distance(out.fighters.me.pelvis, me.pelvis)).toBeLessThan(4.1); // + rounding to 0.1 cm
  });

  it('also separates inside a transition', () => {
    // He passes over me from back to front: clear at both steps, his feet through my head
    // halfway.
    // Shifted by hand: translateFighter clamps into the schema bounds.
    const over = (x: number) =>
      Object.fromEntries(
        // z + 15: his left foot passes right over my head (the legs hang from the hip joints).
        Object.entries(me).map(([j, [px, py, pz]]) => [j, [px + x, py + 150, pz + 15]]),
      ) as CurrentFighterPose;
    const [a, b] = [makePose(me, over(-60)), makePose(me, over(60))];
    expect(maxPenetration(a) + maxPenetration(b)).toBe(0);
    expect(transitionPenetration(a, b)?.between).toMatch(/me head x opponent (foot|shin)/);
    const [outA, outB] = separateTechnique([a, b], { iterations: 120 });
    expect(outA && outB && transitionPenetration(outA, outB)).toBeNull();
  }, 30_000); // the relaxation is slow on CI runners
});

describe('separateTechnique guard', () => {
  it('never leaves a fighter a mirror image of itself', () => {
    // Bodies deep in each other: whatever the push, no fighter may come out mirrored.
    const out = separateBodies(makePose(me, facing(5)), { maxMoveCm: 60 });
    expect(handednessScore(out.fighters.me)).toBeGreaterThan(-15);
    expect(handednessScore(out.fighters.opponent)).toBeGreaterThan(-15);
  });
});

describe('bentNecks', () => {
  it('flags a head bent past 60 degrees from the spine, not an upright one', () => {
    expect(bentNecks(makePose(me, translateFighter(me, [0, 0, 300])))).toEqual([]);
    const tucked = { ...me, head: [me.neck[0] + 20, me.neck[1] - 8, me.neck[2]] as Vec3 };
    expect(
      bentNecks(makePose(tucked, translateFighter(me, [0, 0, 300]))).map((n) => n.fighter),
    ).toEqual(['me']);
  });
});

describe('separateTechnique and necks', () => {
  it('never leaves a head bent past what a neck does', () => {
    // A head pushed by the other body: whatever the push, it comes out within the limit.
    const tucked = { ...me, head: [me.neck[0] + 20, me.neck[1] - 8, me.neck[2]] as Vec3 };
    const out = separateBodies(makePose(tucked, facing(30)));
    expect(bentNecks(out)).toEqual([]);
  });
});

describe('crossings', () => {
  // The other fighter's left forearm, lying across my right thigh: `gap` cm between the two axes.
  const far = translateFighter(me, [0, 0, 300]);
  const mid = (a: Vec3, b: Vec3, k: number): Vec3 => [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
  const across = (k: number, gap: number): CurrentFighterPose => {
    const [x, y, z] = mid(me.hipR, me.kneeR, k);
    return {
      ...far,
      elbowL: [x + gap, y, z + 14],
      handL: [x + gap, y, z - 14],
      handTipL: [x + gap, y, z - 22],
    };
  };
  const pairs = (gap: number, k = 0.85) =>
    bodyCrossings(makePose(me, across(k, gap))).map((c) => c.between);
  const PAIR = 'me thighR x opponent forearmL';

  it('flags a forearm through a thigh, not one resting on it', () => {
    expect(pairs(0)).toContain(PAIR);
    expect(pairs(10)).not.toContain(PAIR);
  });

  it('counts the shorts on the upper thigh only', () => {
    expect(pairs(8.5, 0.3)).toContain(PAIR);
    expect(pairs(8.5, 0.85)).not.toContain(PAIR);
  });

  it('finds a crossing inside a transition whose two ends are clean', () => {
    const before = makePose(me, across(0.85, 25));
    const after = makePose(me, across(0.85, -25));
    expect(bodyCrossings(before)).toEqual([]);
    expect(bodyCrossings(after)).toEqual([]);
    const hit = transitionCrossings(before, after).find((c) => c.between === PAIR);
    expect(hit?.at).toBeGreaterThan(0.2);
    expect(hit?.at).toBeLessThan(0.8);
  });

  // Right upper arm folded across the own chest: joints as [forward, out to the right, up] of the chest.
  const folded = (shoulder: Vec3, elbow: Vec3): CurrentFighterPose => {
    const { up, fwd, left } = bodyFrame(me);
    const place = ([f, out, u]: Vec3): Vec3 =>
      me.chest.map(
        (c, i) => c + f * (fwd[i] ?? 0) - out * (left[i] ?? 0) + u * (up[i] ?? 0),
      ) as Vec3;
    return { ...me, shoulderR: place(shoulder), elbowR: place(elbow) };
  };
  const OWN_CHEST = 'me upperArmR x me trunk';
  const ownChest = (f: CurrentFighterPose) => bodyCrossings(makePose(f, far)).map((c) => c.between);

  it.each<[string, Vec3, Vec3]>([
    ['elbow past the midline', [0.4, 17, 10.7], [17, -1.7, -6.6]],
    ['elbow past the midline, lower', [0.3, 17, 10.8], [15.7, -1.1, -8.1]],
  ])('flags an upper arm through its own chest: %s', (_, shoulder, elbow) => {
    expect(ownChest(folded(shoulder, elbow))).toContain(OWN_CHEST);
  });

  it.each<[string, Vec3, Vec3]>([
    ['resting on the ribs', [0.3, 17, 10.8], [21, 8.3, -9.9]],
    ['pressed against the belly', [-2.5, 16.6, 10.7], [13.7, 6.6, -12.5]],
    ['raised across the chest', [-2.7, 16.5, 11], [21.9, -0.3, 17.3]],
    ['level across the chest', [-2.6, 16.1, 12.1], [23.3, 0.2, 10.8]],
  ])('leaves an upper arm touching its own chest: %s', (_, shoulder, elbow) => {
    expect(ownChest(folded(shoulder, elbow))).not.toContain(OWN_CHEST);
  });

  it('reports it at the step that crosses, not again on the way there', () => {
    // The elbow swings from the right side to across the chest, close to the body.
    const from = makePose(folded([0.3, 17, 10.8], [3, 24, -19]), far);
    const to = makePose(folded([0.3, 17, 10.8], [15.7, -1.1, -8.1]), far);
    expect(ownChest(from.fighters.me)).not.toContain(OWN_CHEST);
    const middle = makePose(folded([0.3, 17, 10.8], [21, 8.3, -9.9]), far);
    expect(transitionCrossings(from, middle).map((c) => c.between)).not.toContain(OWN_CHEST);
    // Reported at the step that crosses, not a second time on the way to it.
    expect(ownChest(to.fighters.me)).toContain(OWN_CHEST);
    expect(transitionCrossings(from, to).map((c) => c.between)).not.toContain(OWN_CHEST);
  });
});
