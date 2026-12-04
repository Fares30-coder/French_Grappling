import type { Graph, TechniqueDetail, TechniqueList } from '@tatamap/shared';
import { describe, expect, it } from 'vitest';
import { prerenderPages, renderSitemap } from './prerender';

const TEMPLATE =
  '<!doctype html><html><head><title>Tatamap</title><script nonce="__CSP_NONCE__"></script></head><body><div id="root"></div></body></html>';
const ORIGIN = 'https://tatamap.fr';

const garde = { slug: 'garde-fermee', name: 'Garde fermée', role: 'bottom' } as const;
const montee = { slug: 'montee', name: 'Montée', role: 'top' } as const;
const summary = { category: 'sweep', level: 'beginner', gi: 'both' } as const;
// The prerender never reads poses.
const pose = {} as TechniqueDetail['steps'][number]['pose'];

const ciseau: TechniqueDetail = {
  slug: 'ciseau',
  name: 'Ciseau <garde>',
  ...summary,
  keyPoints: ['Casse sa posture'],
  commonMistakes: ['Rester à plat'],
  startPosition: garde,
  endPosition: montee,
  tags: [{ slug: 'gi', name: 'Gi' }],
  steps: [
    {
      order: 1,
      title: 'Prise du col',
      text: 'Tire "fort" & vite __CSP_NONCE__',
      transitionMs: 1000,
      pose,
    },
  ],
  chains: [{ type: 'followup', technique: { slug: 'kimura', name: 'Kimura', ...summary } }],
};
const list: TechniqueList = {
  techniques: [
    {
      slug: 'ciseau',
      name: ciseau.name,
      ...summary,
      startPosition: garde,
      endPosition: montee,
      tags: [],
      stepCount: 1,
      preview: pose,
    },
    {
      slug: 'kimura',
      name: 'Kimura',
      ...summary,
      category: 'submission',
      startPosition: garde,
      endPosition: null,
      tags: [],
      stepCount: 3,
      preview: pose,
    },
  ],
};
const graph: Graph = {
  nodes: [{ ...garde, description: 'Les jambes croisées.', techniqueCount: 2 }],
  edges: [
    {
      technique: { slug: 'ciseau', name: ciseau.name, ...summary },
      from: 'garde-fermee',
      to: 'montee',
    },
  ],
};

const pages = () =>
  prerenderPages({ template: TEMPLATE, list, details: [ciseau], graph, origin: ORIGIN });

describe('prerenderPages', () => {
  it('writes the home, the library, the map and one file per technique', () => {
    expect([...pages().keys()]).toEqual([
      'index.html',
      'bibliotheque.html',
      'carte.html',
      'a-propos.html',
      'techniques/ciseau.html',
    ]);
  });

  it('puts the technique text, escaped, inside #root and keeps the rest of the template', () => {
    const html = pages().get('techniques/ciseau.html') ?? '';
    expect(html).toContain('<title data-prerender>Ciseau &lt;garde&gt; · Tatamap</title>');
    expect(html).toContain('<link rel="canonical" href="https://tatamap.fr/techniques/ciseau">');
    expect(html).toContain('<h1>Ciseau &lt;garde&gt;</h1>');
    expect(html).toContain('Tire &quot;fort&quot; &amp; vite');
    expect(html).toContain('Casse sa posture');
    expect(html).toContain('Suite : <a href="/techniques/kimura">Kimura</a>');
    expect(html).toContain('<script nonce="__CSP_NONCE__">');
    expect(html.match(/__CSP_NONCE__/g)).toHaveLength(1);
    expect(html).not.toContain('<title>Tatamap</title>');
    expect(html).not.toContain('<div id="root"></div>');
  });

  it('links every technique from the home page and the library', () => {
    for (const file of ['index.html', 'bibliotheque.html']) {
      const html = pages().get(file) ?? '';
      expect(html).toContain('href="/techniques/ciseau"');
      expect(html).toContain('href="/techniques/kimura"');
    }
    expect(pages().get('carte.html')).toContain('Les jambes croisées.');
    expect(pages().get('a-propos.html')).toContain('<h2>Comment les animations sont faites</h2>');
  });

  it('refuses a template without the expected title or root', () => {
    expect(() =>
      prerenderPages({ template: '<html></html>', list, details: [], graph, origin: ORIGIN }),
    ).toThrow(/prerender/);
  });
});

describe('renderSitemap', () => {
  it('lists the pages and the techniques', () => {
    const xml = renderSitemap(ORIGIN, list);
    expect(xml).toContain('<loc>https://tatamap.fr/</loc>');
    expect(xml).toContain('<loc>https://tatamap.fr/carte</loc>');
    expect(xml).toContain('<loc>https://tatamap.fr/techniques/kimura</loc>');
    expect(xml.match(/<url>/g)).toHaveLength(6);
  });
});
