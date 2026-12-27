import { describe, expect, it } from 'vitest';
import { techniquePageDescription, techniquePageTitle } from './technique-page';

describe('technique page texts', () => {
  it('names the sport in the title, with a single parenthesis', () => {
    expect(techniquePageTitle({ name: 'Triangle depuis la garde fermée' })).toBe(
      'Triangle depuis la garde fermée (JJB) · Tatamap',
    );
    expect(techniquePageTitle({ name: 'Renversement « waiter » (demi-garde profonde)' })).toBe(
      'Renversement « waiter » (demi-garde profonde, JJB) · Tatamap',
    );
  });

  it('describes what the page teaches', () => {
    expect(
      techniquePageDescription({
        name: 'Triangle depuis la garde fermée',
        level: 'intermediate',
        steps: Array.from({ length: 11 }),
      }),
    ).toBe(
      'Triangle depuis la garde fermée en jiu-jitsu brésilien : 11 étapes en 3D expliquées en français, points clés et erreurs à éviter. Niveau intermédiaire.',
    );
  });
});
