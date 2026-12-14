import { describe, expect, it } from 'vitest';
import { scoreOf } from './score';

const end = (slug: string) => ({ slug });

describe('scoreOf', () => {
  it('scores a sweep 2, and tells the mount comes on top', () => {
    expect(scoreOf({ category: 'sweep', endPosition: end('controle-lateral') })).toEqual({
      kind: 'points',
      points: 2,
      label: 'Renversement',
    });
    expect(scoreOf({ category: 'sweep', endPosition: end('montee') })).toMatchObject({
      points: 2,
      next: 'puis +4 si tu tiens la montée 3 s',
    });
  });

  it('scores taking the back 4, whatever the category', () => {
    expect(scoreOf({ category: 'sweep', endPosition: end('dos') })).toMatchObject({ points: 4 });
  });

  it('scores a pass 3 and a takedown 2', () => {
    expect(scoreOf({ category: 'pass', endPosition: end('controle-lateral') })).toMatchObject({
      points: 3,
    });
    expect(scoreOf({ category: 'takedown', endPosition: null })).toMatchObject({ points: 2 });
  });

  it('gives no points to a submission or an escape', () => {
    expect(scoreOf({ category: 'submission', endPosition: null })).toEqual({ kind: 'submission' });
    expect(scoreOf({ category: 'escape', endPosition: end('garde-fermee') })).toEqual({
      kind: 'none',
    });
  });
});
