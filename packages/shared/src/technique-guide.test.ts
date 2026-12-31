import { describe, expect, it } from 'vitest';
import { guideTechniqueLinks, techniqueGuideSchema } from './technique-guide';

const guide = {
  intro: [['Avant ', { technique: 'kimura', text: 'la kimura' }, ' après.']],
  reactionsIntro: [{ technique: 'triangle', text: 'triangle' }],
  reactions: [{ lead: 'Il recule.', text: ['Passe au ', { technique: 'ciseau', text: 'ciseau' }] }],
  safety: [[{ href: 'https://example.org/regles', text: 'règles' }]],
};

describe('techniqueGuideSchema', () => {
  it('keeps the spaces around links and lists the linked slugs', () => {
    const parsed = techniqueGuideSchema.parse(guide);
    expect(parsed).toEqual(guide);
    expect(guideTechniqueLinks(parsed)).toEqual(['kimura', 'triangle', 'ciseau']);
  });

  it.each(['http://example.org', 'javascript:alert(1)', 'data:text/html,x', '/techniques/kimura'])(
    'refuses the source %s',
    (href) => {
      const safety = [[{ href, text: 'x' }]];
      expect(techniqueGuideSchema.safeParse({ ...guide, safety }).success).toBe(false);
    },
  );

  it('refuses a link slug that is not a slug, and empty text', () => {
    for (const piece of [{ technique: '../admin', text: 'x' }, '', '   ']) {
      expect(techniqueGuideSchema.safeParse({ ...guide, intro: [[piece]] }).success).toBe(false);
    }
  });
});
