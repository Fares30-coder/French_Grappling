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
 * Points of the IBJJF rules: taking the back 4, guard pass 3, sweep 2, takedown 2. A sweep that
 * lands in the mount also scores the mount (4) once held 3 seconds. Derived on the front from the
 * category and the end position; to be checked by the coach.
 */
export function scoreOf(t: Scored): Score {
  if (t.category === 'submission') return { kind: 'submission' };
  const end = t.endPosition?.slug;
  if (end === 'dos') return { kind: 'points', points: 4, label: 'Prise du dos' };
  if (t.category === 'sweep') {
    return end === 'montee'
      ? {
          kind: 'points',
          points: 2,
          label: 'Renversement',
          next: 'puis +4 si tu tiens la montée 3 s',
        }
      : { kind: 'points', points: 2, label: 'Renversement' };
  }
  if (t.category === 'pass') return { kind: 'points', points: 3, label: 'Passage de garde' };
  if (t.category === 'takedown') return { kind: 'points', points: 2, label: 'Projection' };
  return { kind: 'none' };
}
