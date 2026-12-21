import type { Category } from '@tatamap/shared';

type Scored = {
  category: Category;
  endPosition: { slug: string } | null;
};

/** What a technique is worth under the IBJJF rules, from its category and where it ends. */
export type Score =
  | { kind: 'points'; points: number; label: string; next?: string }
  | { kind: 'submission' }
  | { kind: 'none' };

/**
 * Points of the IBJJF rules: taking the back 4 (both hooks in, ankles not crossed),
 * guard pass 3, sweep 2, takedown 2, after 3 seconds of control. A sweep that lands in the mount
 * also scores the mount (4), with a single 3-second count at the end of the sequence. Derived on
 * the front from the category and the end position; checked by the coach on 2026-12-14 and against
 * the IBJJF rules on 2026-12-21.
 */
export function scoreOf(t: Scored): Score {
  if (t.category === 'submission') return { kind: 'submission' };
  const end = t.endPosition?.slug;
  if (end === 'dos') {
    return {
      kind: 'points',
      points: 4,
      label: 'Prise du dos',
      next: 'avec les deux crochets, tenus 3\u00a0s',
    };
  }
  if (t.category === 'sweep') {
    return end === 'montee'
      ? {
          kind: 'points',
          points: 2,
          label: 'Renversement',
          next: 'puis +4 en montée (3\u00a0s de contrôle à la fin)',
        }
      : { kind: 'points', points: 2, label: 'Renversement', next: 'position tenue 3\u00a0s' };
  }
  if (t.category === 'pass') return { kind: 'points', points: 3, label: 'Passage de garde' };
  if (t.category === 'takedown') return { kind: 'points', points: 2, label: 'Projection' };
  return { kind: 'none' };
}
