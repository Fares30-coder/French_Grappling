import {
  ABOUT_DESCRIPTION,
  ABOUT_LEAD,
  ABOUT_SECTIONS,
  ABOUT_TITLE,
  APP_STORE_LABEL,
  APP_STORE_URL,
  CATEGORY_LABELS_FR,
  CHAIN_TYPE_LABELS_FR,
  GI_MODE_LABELS_FR,
  type Graph,
  type GuideParagraph,
  LEGAL_NOTICE_DESCRIPTION,
  LEGAL_NOTICE_TITLE,
  LEVEL_LABELS_FR,
  type LegalIdentity,
  type LegalInline,
  type LegalSection,
  type LegalText,
  legalNoticeSections,
  legalTodo,
  POSITION_ROLE_LABELS_FR,
  type PositionDetail,
  PRIVACY_DESCRIPTION,
  PRIVACY_LEAD,
  PRIVACY_TITLE,
  positionPageDescription,
  positionPageTitle,
  privacySections,
  TECHNIQUE_GUIDE_TITLES,
  TERMS_DESCRIPTION,
  TERMS_LEAD,
  TERMS_TITLE,
  type TechniqueDetail,
  type TechniqueGuide,
  type TechniqueList,
  type TechniqueSummary,
  techniquePageDescription,
  techniquePageTitle,
  termsSections,
} from '@tatamap/shared';

// Static HTML of the public pages (ADR 0006): the app is a client-rendered SPA, so without this
// every URL serves an empty <div id="root"> and crawlers (search, AdSense review) see no content.
// Each page gets its title, description, canonical URL and its text inside #root; the app replaces
// that markup when it starts (createRoot, not hydration), so it only has to say the same thing.

export type PrerenderInput = {
  /** dist/index.html of the Vite build. */
  template: string;
  list: TechniqueList;
  details: ReadonlyArray<TechniqueDetail>;
  /** Long texts by technique slug; absent or null = the page has none. */
  guides?: ReadonlyMap<string, TechniqueGuide | null>;
  positions: ReadonlyArray<PositionDetail>;
  graph: Graph;
  /** e.g. https://tatamap.fr, no trailing slash. */
  origin: string;
  /** Publisher identity (build variables, never in the repo). */
  legal: LegalIdentity;
  /** The build shows AdSense ads: the privacy policy says so. */
  adsense: boolean;
};

/** File path in dist/ (served without the .html by the assets layer) → HTML. */
export type PrerenderedPages = Map<string, string>;

const TITLE = '<title>Tatamap</title>';
const ROOT = '<div id="root"></div>';

export const HOME_TITLE = 'Tatamap · Le jiu-jitsu en 3D et en français';
export const HOME_DESCRIPTION =
  'Techniques de jiu-jitsu brésilien et de grappling en français, décomposées étape par étape en 3D orientable, et la carte des positions qui les relie.';

export function escapeHtml(text: string): string {
  return (
    text
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;')
      // The Worker turns this placeholder into the response's CSP nonce: never let content carry it.
      .replaceAll('__CSP_NONCE__', '&#95;_CSP_NONCE__')
  );
}

const e = escapeHtml;
const techniqueUrl = (slug: string) => `/techniques/${slug}`;
const link = (t: Pick<TechniqueSummary, 'slug' | 'name'>) =>
  `<a href="${techniqueUrl(t.slug)}">${e(t.name)}</a>`;
const positionLink = (p: Pick<PositionDetail, 'slug' | 'name'>) =>
  `<a href="/positions/${p.slug}">${e(p.name)}</a>`;
const items = (list: ReadonlyArray<string>) =>
  `<ul>${list.map((i) => `<li>${i}</li>`).join('')}</ul>`;
const summaryLine = (t: TechniqueSummary) =>
  [CATEGORY_LABELS_FR[t.category], LEVEL_LABELS_FR[t.level], GI_MODE_LABELS_FR[t.gi]].join(' · ');

type Page = { path: string; title: string; description: string; body: string };

function fill(template: string, origin: string, page: Page): string {
  if (!template.includes(TITLE) || !template.includes(ROOT))
    throw new Error('index.html no longer has the <title> or the #root expected by the prerender');
  const url = `${origin}${page.path}`;
  // data-prerender: removed by the app at start-up (bootstrap.tsx), which renders its own <title>
  // and description; the canonical and Open Graph tags stay.
  const head = [
    `<title data-prerender>${e(page.title)}</title>`,
    `<meta name="description" content="${e(page.description)}" data-prerender>`,
    `<link rel="canonical" href="${e(url)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Tatamap">`,
    `<meta property="og:locale" content="fr_FR">`,
    `<meta property="og:title" content="${e(page.title)}">`,
    `<meta property="og:description" content="${e(page.description)}">`,
    `<meta property="og:url" content="${e(url)}">`,
  ].join('\n    ');
  const body = `<div id="root"><main class="mx-auto flex max-w-[1180px] flex-col gap-5 px-4 py-10 md:px-16">${page.body}</main></div>`;
  return template.replace(TITLE, () => head).replace(ROOT, () => body);
}

const nav =
  '<nav><a href="/">Tatamap</a> <a href="/bibliotheque">Bibliothèque</a> <a href="/carte">Carte des positions</a> <a href="/a-propos">À propos</a></nav>';

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

/** "Par où commencer", as on the home page: techniques grouped by start position, busiest first. */
function byStartPosition(list: TechniqueList): string {
  const groups = new Map<
    string,
    { slug: string; name: string; techniques: TechniqueList['techniques'] }
  >();
  for (const t of list.techniques) {
    const group = groups.get(t.startPosition.slug) ?? {
      slug: t.startPosition.slug,
      name: t.startPosition.name,
      techniques: [],
    };
    group.techniques.push(t);
    groups.set(t.startPosition.slug, group);
  }
  return [...groups.values()]
    .sort((a, b) => b.techniques.length - a.techniques.length || a.name.localeCompare(b.name, 'fr'))
    .map(
      (g) =>
        `<h3>${positionLink(g)}</h3><p>${plural(g.techniques.length, 'technique')}</p>${items(
          g.techniques.map(
            (t) => `${link(t)} : ${t.endPosition ? e(t.endPosition.name) : 'soumission'}`,
          ),
        )}`,
    )
    .join('');
}

function homePage(list: TechniqueList): Page {
  const body = [
    nav,
    // The blue first screen, at the size of the app's (index.css): no dark-to-blue flash.
    '<div class="prerender-hero"><h1>Le jiu-jitsu brésilien en 3D, expliqué en français</h1>',
    `<p>${list.techniques.length} techniques décomposées étape par étape, à regarder sous tous les angles, et la carte des positions qui les relie.</p>`,
    '<p><a href="/bibliotheque">Ouvrir la bibliothèque</a> <a href="/carte">Voir la carte des positions</a></p>',
    `<p><a href="${APP_STORE_URL}">${e(APP_STORE_LABEL)}</a></p></div>`,
    '<h2>Par où commencer</h2>',
    byStartPosition(list),
    "<h2>Tu donnes des cours ?</h2><p>Projette une technique sur l'écran du dojo, mets-la en pause sur chaque étape, puis envoie le lien à tes élèves pour qu'ils la revoient chez eux.</p>",
  ].join('');
  return { path: '/', title: HOME_TITLE, description: HOME_DESCRIPTION, body };
}

function libraryPage(list: TechniqueList): Page {
  const rows = list.techniques.map((t) => {
    const route = t.endPosition
      ? `${e(t.startPosition.name)} → ${e(t.endPosition.name)}`
      : `depuis ${e(t.startPosition.name)}`;
    return `${link(t)} : ${e(summaryLine(t))}, ${route}, ${t.stepCount} étapes`;
  });
  return {
    path: '/bibliotheque',
    title: 'Bibliothèque · Tatamap',
    description: `Les ${list.techniques.length} techniques de jiu-jitsu brésilien de Tatamap, animées étape par étape en 3D et expliquées en français.`,
    body: `${nav}<h1>Bibliothèque</h1>${items(rows)}`,
  };
}

function mapPage(graph: Graph): Page {
  const sections = graph.nodes.map((p) => {
    const from = graph.edges.filter((edge) => edge.from === p.slug);
    const to = graph.edges.filter((edge) => edge.to === p.slug);
    return [
      `<h2>${positionLink(p)}</h2>`,
      `<p>${e(POSITION_ROLE_LABELS_FR[p.role])}. ${e(p.description)}</p>`,
      from.length
        ? `<h3>Depuis cette position</h3>${items(from.map((x) => link(x.technique)))}`
        : '',
      to.length ? `<h3>Pour y arriver</h3>${items(to.map((x) => link(x.technique)))}` : '',
    ].join('');
  });
  return {
    path: '/carte',
    title: 'Carte des positions · Tatamap',
    description:
      'La carte des positions du jiu-jitsu brésilien : chaque position est un lieu, chaque technique un chemin de l’une à l’autre.',
    body: `${nav}<h1>Carte des positions</h1>${sections.join('')}`,
  };
}

function positionPage(p: PositionDetail, graph: Graph): Page {
  const from = graph.edges.filter((edge) => edge.from === p.slug);
  const to = graph.edges.filter((edge) => edge.to === p.slug);
  const sections = (p.guide?.sections ?? []).map((s) =>
    [
      `<h2>${e(s.title)}</h2>`,
      ...s.paragraphs.map((x) => `<p>${e(x)}</p>`),
      s.items.length ? items(s.items.map(e)) : '',
    ].join(''),
  );
  const techniques = (title: string, edges: Graph['edges']) =>
    edges.length ? `<h2>${title}</h2>${items(edges.map((x) => link(x.technique)))}` : '';
  return {
    path: `/positions/${p.slug}`,
    title: positionPageTitle(p),
    description: positionPageDescription(p),
    body: [
      nav,
      `<h1>${e(p.name)}</h1>`,
      `<p>${e(POSITION_ROLE_LABELS_FR[p.role])}. ${e(p.description)}</p>`,
      ...sections,
      techniques('Techniques depuis cette position', from),
      techniques('Techniques pour y arriver', to),
    ].join(''),
  };
}

function aboutPage(): Page {
  const sections = ABOUT_SECTIONS.map(
    (s) => `<h2>${e(s.title)}</h2>${s.paragraphs.map((x) => `<p>${e(x)}</p>`).join('')}`,
  );
  return {
    path: '/a-propos',
    title: `${ABOUT_TITLE} · Tatamap`,
    description: ABOUT_DESCRIPTION,
    body: `${nav}<h1>${e(ABOUT_TITLE)}</h1><p>${e(ABOUT_LEAD)}</p>${sections.join('')}`,
  };
}

function legalInline(part: LegalInline): string {
  if (typeof part === 'string') return e(part);
  if (part.kind === 'strong') return `<strong>${e(part.text)}</strong>`;
  if (part.kind === 'link') return `<a href="${e(part.href)}">${e(part.text)}</a>`;
  return e(part.value ?? legalTodo(part.label));
}

const legalText = (text: LegalText) => text.map(legalInline).join('');

function legalSections(sections: ReadonlyArray<LegalSection>): string {
  return sections
    .map((s) => {
      const blocks = s.blocks.map((b) =>
        b.kind === 'list' ? items(b.items.map(legalText)) : `<p>${legalText(b.text)}</p>`,
      );
      const id = s.id ? ` id="${e(s.id)}"` : '';
      return `<h2${id}>${e(s.title)}</h2>${blocks.join('')}`;
    })
    .join('');
}

function legalNoticePage(legal: LegalIdentity): Page {
  return {
    path: '/mentions-legales',
    title: `${LEGAL_NOTICE_TITLE} · Tatamap`,
    description: LEGAL_NOTICE_DESCRIPTION,
    body: `${nav}<h1>${e(LEGAL_NOTICE_TITLE)}</h1>${legalSections(legalNoticeSections(legal))}`,
  };
}

function privacyPage(legal: LegalIdentity, adsense: boolean): Page {
  return {
    path: '/confidentialite',
    title: `${PRIVACY_TITLE} · Tatamap`,
    description: PRIVACY_DESCRIPTION,
    body: `${nav}<h1>${e(PRIVACY_TITLE)}</h1><p>${e(PRIVACY_LEAD)}</p>${legalSections(privacySections(legal, adsense))}`,
  };
}

function termsPage(legal: LegalIdentity): Page {
  return {
    path: '/conditions',
    title: `${TERMS_TITLE} · Tatamap`,
    description: TERMS_DESCRIPTION,
    body: `${nav}<h1>${e(TERMS_TITLE)}</h1><p>${e(TERMS_LEAD)}</p>${legalSections(termsSections(legal))}`,
  };
}

const guideParagraph = (pieces: GuideParagraph): string =>
  pieces
    .map((p) => {
      if (typeof p === 'string') return e(p);
      if ('technique' in p) return link({ slug: p.technique, name: p.text });
      return `<a href="${e(p.href)}" rel="noreferrer noopener">${e(p.text)}</a>`;
    })
    .join('');
const guideSection = (title: string, html: string) => `<h2>${e(title)}</h2>${html}`;
const guideParagraphs = (list: ReadonlyArray<GuideParagraph>) =>
  list.map((p) => `<p>${guideParagraph(p)}</p>`).join('');

function techniquePage(
  t: TechniqueDetail,
  list: TechniqueList,
  guide: TechniqueGuide | null,
): Page {
  const route = t.endPosition
    ? `<p>Départ : ${positionLink(t.startPosition)}. Arrivée : ${positionLink(t.endPosition)}.</p>`
    : `<p>Départ : ${positionLink(t.startPosition)}.</p>`;
  const steps = t.steps
    .map((s) => `<li><h3>${e(s.title)}</h3>${s.text ? `<p>${e(s.text)}</p>` : ''}</li>`)
    .join('');
  const siblings = list.techniques.filter(
    (o) => o.slug !== t.slug && o.startPosition.slug === t.startPosition.slug,
  );
  const body = [
    nav,
    `<h1>${e(t.name)}</h1>`,
    `<p>${e(summaryLine(t))}</p>`,
    route,
    `<h2>Les étapes</h2><ol>${steps}</ol>`,
    guide ? guideSection(TECHNIQUE_GUIDE_TITLES.intro, guideParagraphs(guide.intro)) : '',
    t.keyPoints.length ? `<h2>Points clés</h2>${items(t.keyPoints.map(e))}` : '',
    t.commonMistakes.length ? `<h2>Erreurs fréquentes</h2>${items(t.commonMistakes.map(e))}` : '',
    guide
      ? guideSection(
          TECHNIQUE_GUIDE_TITLES.reactions,
          (guide.reactionsIntro ? guideParagraphs([guide.reactionsIntro]) : '') +
            items(
              guide.reactions.map((r) => `<strong>${e(r.lead)}</strong> ${guideParagraph(r.text)}`),
            ),
        ) + guideSection(TECHNIQUE_GUIDE_TITLES.safety, guideParagraphs(guide.safety))
      : '',
    t.chains.length
      ? `<h2>Enchaînements</h2>${items(t.chains.map((c) => `${e(CHAIN_TYPE_LABELS_FR[c.type])} : ${link(c.technique)}`))}`
      : '',
    siblings.length
      ? `<h2>Autres techniques depuis ${e(t.startPosition.name)}</h2>${items(siblings.map(link))}`
      : '',
    t.tags.length ? `<p>Tags : ${t.tags.map((x) => e(x.name)).join(', ')}</p>` : '',
  ].join('');
  return {
    path: techniqueUrl(t.slug),
    title: techniquePageTitle(t),
    description: techniquePageDescription(t),
    body,
  };
}

const FILE: Record<string, string> = {
  '/': 'index.html',
  '/bibliotheque': 'bibliotheque.html',
  '/carte': 'carte.html',
  '/a-propos': 'a-propos.html',
  '/mentions-legales': 'mentions-legales.html',
  '/confidentialite': 'confidentialite.html',
  '/conditions': 'conditions.html',
};

export function prerenderPages(input: PrerenderInput): PrerenderedPages {
  const { template, list, details, guides, positions, graph, origin, legal, adsense } = input;
  const pages = [
    homePage(list),
    libraryPage(list),
    mapPage(graph),
    aboutPage(),
    legalNoticePage(legal),
    privacyPage(legal, adsense),
    termsPage(legal),
    ...details.map((t) => techniquePage(t, list, guides?.get(t.slug) ?? null)),
    ...positions.map((p) => positionPage(p, graph)),
  ];
  const out: PrerenderedPages = new Map();
  for (const page of pages)
    out.set(FILE[page.path] ?? `${page.path.slice(1)}.html`, fill(template, origin, page));
  return out;
}

/** The URLs of the prerendered pages, for crawlers. `dates`: technique slug → YYYY-MM-DD. */
export function renderSitemap(
  origin: string,
  list: TechniqueList,
  positions: ReadonlyArray<PositionDetail>,
  dates: ReadonlyMap<string, string> = new Map(),
): string {
  const paths: string[] = [
    '/',
    '/bibliotheque',
    '/carte',
    '/a-propos',
    '/mentions-legales',
    '/confidentialite',
    '/conditions',
    ...positions.map((p) => `/positions/${p.slug}`),
  ];
  const url = (path: string, date?: string) =>
    `  <url><loc>${e(`${origin}${path}`)}</loc>${date ? `<lastmod>${e(date)}</lastmod>` : ''}</url>`;
  const urls = [
    ...paths.map((p) => url(p)),
    ...list.techniques.map((t) => url(techniqueUrl(t.slug), dates.get(t.slug))),
  ].join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
