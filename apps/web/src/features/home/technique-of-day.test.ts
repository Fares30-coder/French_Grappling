import { describe, expect, it } from 'vitest';
import { techniqueOfDay } from './technique-of-day';

const list = (n: number) => Array.from({ length: n }, (_, i) => ({ slug: `t${i}` }));

describe('techniqueOfDay', () => {
  it('is the same all day, whatever the order of the list', () => {
    const morning = techniqueOfDay(list(14), new Date(2026, 11, 15, 0, 5));
    const evening = techniqueOfDay(list(14).reverse(), new Date(2026, 11, 15, 23, 55));
    expect(morning).toEqual(evening);
  });

  it('shows every technique once before repeating one', () => {
    for (const n of [1, 2, 3, 6, 14, 15, 30]) {
      const shown = list(n).map(
        (_, day) => techniqueOfDay(list(n), new Date(2026, 11, 15 + day))?.slug,
      );
      expect(new Set(shown).size).toBe(n);
    }
  });

  it('skips the excluded one, and handles an empty list', () => {
    expect(techniqueOfDay(list(1), new Date(), 't0')).toBeUndefined();
    expect(techniqueOfDay([], new Date())).toBeUndefined();
  });
});
