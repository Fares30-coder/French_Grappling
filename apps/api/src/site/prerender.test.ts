import type { Graph, PositionDetail, TechniqueDetail, TechniqueList } from '@tatamap/shared';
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

const positions: PositionDetail[] = [
  {
    ...garde,
    description: 'Les jambes croisées.',
    guide: {
      summary: 'Le guide de la garde.',
      sections: [{ title: 'Contrôles', paragraphs: ['Casse <vite>'], items: ['Tiens la manche'] }],
    },
  },
];

const legal = {
  name: 'Jeanne <Test>',
  status: 'micro-entrepreneur',
  siret: null,
  address: '1 rue du Test',
  email: 'contact@example.org',
  director: 'Jeanne Test',
};
const input = {
  template: TEMPLATE,
  list,
  details: [ciseau],
  positions,
  graph,
  origin: ORIGIN,
  legal,
};
const pages = (adsense = true) => prerenderPages({ ...input, adsense });

describe('prerenderPages', () => {
  it('writes the home, the library, the map and one file per technique', () => {
    expect([...pages().keys()]).toEqual([
      'index.html',
      'bibliotheque.html',
      'carte.html',
      'a-propos.html',
      'mentions-legales.html',
      'confidentialite.html',
      'conditions.html',
      'techniques/ciseau.html',
      'positions/garde-fermee.html',
    ]);
  });

  it('puts the technique text, escaped, inside #root and keeps the rest of the template', () => {
    const html = pages().get('techniques/ciseau.html') ?? '';
    expect(html).toContain('<title data-prerender>Ciseau &lt;garde&gt; (JJB) · Tatamap</title>');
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

  it('puts the long text in page order, escaped, with its links', () => {
    const guides = new Map([
      [
        'ciseau',
        {
          intro: [['Intro <vite> ', { technique: 'kimura', text: 'la kimura' }, '.']],
          reactionsIntro: ['Avant la liste.'],
          reactions: [{ lead: 'Il <recule>.', text: ['Avance.'] }],
          safety: [[{ href: 'https://example.org/?a="b', text: 'Règles' }]],
        },
      ],
    ]);
    const html =
      prerenderPages({ ...input, guides, adsense: false }).get('techniques/ciseau.html') ?? '';
    expect(html).toContain(
      '<h2>Introduction</h2><p>Intro &lt;vite&gt; <a href="/techniques/kimura">la kimura</a>.</p>',
    );
    expect(html).toContain(
      '<h2>Si l’adversaire réagit</h2><p>Avant la liste.</p><ul><li><strong>Il &lt;recule&gt;.</strong> Avance.</li></ul>',
    );
    expect(html).toContain(
      '<a href="https://example.org/?a=&quot;b" rel="noreferrer noopener">Règles</a>',
    );
    const order = [
      'Les étapes',
      'Introduction',
      'Points clés',
      'Erreurs fréquentes',
      'Si l’adversaire réagit',
      'Sécurité et règles',
      'Enchaînements',
    ].map((title) => html.indexOf(`<h2>${title}</h2>`));
    expect(order).toEqual([...order].sort((x, y) => x - y));
    expect(order).not.toContain(-1);
    expect(pages().get('techniques/ciseau.html')).not.toContain('Introduction');
  });

  it('links the App Store from the home page', () => {
    expect(pages().get('index.html')).toContain(
      '<a href="https://apps.apple.com/app/id6849978541">Télécharger sur l&#39;App Store</a>',
    );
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

  it('writes a page per position with its guide and techniques', () => {
    const html = pages().get('positions/garde-fermee.html') ?? '';
    expect(html).toContain('content="Le guide de la garde."');
    expect(html).toContain(
      '<h2>Contrôles</h2><p>Casse &lt;vite&gt;</p><ul><li>Tiens la manche</li>',
    );
    expect(html).toContain('href="/techniques/ciseau"');
    expect(pages().get('techniques/ciseau.html')).toContain('href="/positions/garde-fermee"');
  });

  it('writes the legal pages in full, with the publisher identity escaped', () => {
    const notice = pages().get('mentions-legales.html') ?? '';
    expect(notice).toContain('<title data-prerender>Mentions légales · Tatamap</title>');
    expect(notice).toContain('est édité par Jeanne &lt;Test&gt;, micro-entrepreneur');
    expect(notice).toContain('[À COMPLÉTER : SIRET]');
    expect(notice).toContain('<a href="/confidentialite">politique de confidentialité</a>');

    const privacy = pages().get('confidentialite.html') ?? '';
    expect(privacy).toContain('<h2>Publicité sur le site (Google AdSense)</h2>');
    expect(privacy).toContain('<strong>Aucun autre traceur sur le site.</strong>');
    expect(privacy).toContain('en écrivant à contact@example.org.');
    // Linked from the Play Store as the data deletion page: the anchor must not change.
    expect(privacy).toContain('<h2 id="tes-droits">Tes droits</h2>');
    expect(privacy).toContain('Une colonne de publicité s&#39;affiche');
    expect(pages(false).get('confidentialite.html')).toContain('peut s&#39;afficher');

    const terms = pages().get('conditions.html') ?? '';
    expect(terms).toContain('<title data-prerender>Conditions d&#39;utilisation · Tatamap</title>');
    expect(terms).toContain('<p>Dernière mise à jour : 18 décembre 2026.</p>');
    expect(terms).toContain(
      'édités par Jeanne &lt;Test&gt; (voir les <a href="/mentions-legales">mentions légales</a>)',
    );
    expect(terms).toContain('<h2>Achat « Sans pub » (application)</h2>');
  });

  it('refuses a template without the expected title or root', () => {
    expect(() => prerenderPages({ ...input, template: '<html></html>', adsense: false })).toThrow(
      /prerender/,
    );
  });
});

describe('renderSitemap', () => {
  it('lists the pages and the techniques', () => {
    const xml = renderSitemap(ORIGIN, list, positions);
    expect(xml).toContain('<loc>https://tatamap.fr/</loc>');
    expect(xml).toContain('<loc>https://tatamap.fr/carte</loc>');
    expect(xml).toContain('<loc>https://tatamap.fr/techniques/kimura</loc>');
    expect(xml).toContain('<loc>https://tatamap.fr/conditions</loc>');
    expect(xml).toContain('<loc>https://tatamap.fr/positions/garde-fermee</loc>');
    expect(xml.match(/<url>/g)).toHaveLength(10);
    expect(xml).not.toContain('<lastmod>');
  });

  it('dates the techniques whose last change is known', () => {
    const xml = renderSitemap(ORIGIN, list, positions, new Map([['ciseau', '2026-12-25']]));
    expect(xml).toContain('/techniques/ciseau</loc><lastmod>2026-12-25</lastmod></url>');
    expect(xml.match(/<lastmod>/g)).toHaveLength(1);
  });
});
