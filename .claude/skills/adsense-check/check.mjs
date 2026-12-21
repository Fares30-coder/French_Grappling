// Read-only check of the public site before an AdSense review. See SKILL.md.
// Usage: node check.mjs [--indexed n] [--clicks n] [--site https://tatamap.fr]
import { parseArgs } from 'node:util';

// Our own thresholds: Google publishes none.
const MIN_WORDS = 400; // technique and position pages, menu excluded
const MIN_INDEXED_SHARE = 0.8;
const MIN_CLICKS = 30; // over 28 days

const { values } = parseArgs({
  options: {
    indexed: { type: 'string' },
    clicks: { type: 'string' },
    site: { type: 'string', default: 'https://tatamap.fr' },
  },
});
const site = values.site.replace(/\/+$/, '');
const count = (name) => {
  if (values[name] === undefined) return null;
  if (!/^\d+$/.test(values[name])) throw new Error(`--${name} attend un nombre entier`);
  return Number(values[name]);
};
const indexed = count('indexed');
const clicks = count('clicks');

const problems = [];
const check = (ok, message) => ok || problems.push(message);
const get = async (path) => {
  const res = await fetch(site + path, { signal: AbortSignal.timeout(15_000) });
  return { status: res.status, text: await res.text() };
};
const match = (html, re) => re.exec(html)?.[1]?.trim() ?? '';
const words = (html) =>
  html
    .slice(html.indexOf('<body'))
    .replace(/<(script|style|nav)\b[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const sitemap = await get('/sitemap.xml');
// The sitemap always names the production origin: keep the paths, so --site works locally.
const paths = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
check(sitemap.status === 200 && paths.length > 0, 'sitemap.xml absent ou vide');

const pages = await Promise.all(
  paths.map(async (path) => {
    const { status, text } = await get(path);
    return {
      path,
      status,
      title: match(text, /<title[^>]*>([^<]*)/),
      description: match(text, /<meta name="description" content="([^"]*)"/),
      noindex: /<meta[^>]+name="robots"[^>]+noindex/i.test(text),
      account: match(text, /<meta name="google-adsense-account" content="([^"]*)"/),
      words: words(text),
      html: text,
    };
  }),
);

const seen = { title: new Map(), description: new Map() };
for (const p of pages) {
  check(p.status === 200, `${p.path} : répond ${p.status}`);
  check(!p.noindex, `${p.path} : interdite d'indexation (noindex)`);
  for (const [key, label] of [
    ['title', 'titre'],
    ['description', 'description'],
  ]) {
    if (!p[key]) problems.push(`${p.path} : ${label} manquant`);
    else if (seen[key].has(p[key]))
      problems.push(`${p.path} : même ${label} que ${seen[key].get(p[key])}`);
    else seen[key].set(p[key], p.path);
  }
}

const content = pages.filter((p) => /^\/(techniques|positions)\//.test(p.path));
check(
  content.some((p) => p.path.startsWith('/positions/')),
  'aucune page de position dans le sitemap',
);
for (const p of content)
  check(p.words >= MIN_WORDS, `${p.path} : ${p.words} mots (minimum visé ${MIN_WORDS})`);

await Promise.all(
  content
    .filter((p) => p.path.startsWith('/techniques/'))
    .map(async ({ path }) => {
      const res = await get(`/data/v1${path}.json`);
      if (res.status !== 200) return problems.push(`${path} : données introuvables`);
      const { steps } = JSON.parse(res.text);
      const empty = steps.filter((s) => !s.text.trim()).length;
      check(empty === 0, `${path} : ${empty} étape(s) sans texte sur ${steps.length}`);
    }),
);

const [ads, robots, missing] = await Promise.all([
  get('/ads.txt'),
  get('/robots.txt'),
  get('/techniques/cette-page-n-existe-pas'),
]);
const account = pages.find((p) => p.path === '/')?.account ?? '';
check(account, "balise google-adsense-account absente de l'accueil");
check(
  ads.status === 200 && account && ads.text.includes(account.replace(/^ca-/, '')),
  'ads.txt absent, ou avec un autre identifiant que la balise',
);
check(
  robots.status === 200 && !/^\s*Disallow:\s*\/\s*$/im.test(robots.text),
  'robots.txt absent, ou bloque tout le site',
);
check(missing.status === 404, `une page inexistante répond ${missing.status} au lieu de 404`);
check(
  pages.find((p) => p.path === '/confidentialite')?.html.includes('AdSense'),
  'la page de confidentialité ne parle pas d’AdSense',
);

const wanted = Math.ceil(paths.length * MIN_INDEXED_SHARE);
if (indexed === null) problems.push('pages indexées : chiffre manquant (--indexed)');
else check(indexed >= wanted, `${indexed} pages indexées sur ${paths.length} (visé : ${wanted})`);
if (clicks === null) problems.push('clics sur 28 jours : chiffre manquant (--clicks)');
else check(clicks >= MIN_CLICKS, `${clicks} clics sur 28 jours (visé : ${MIN_CLICKS})`);

console.log(`${site} : ${paths.length} pages dans le sitemap`);
console.log('Pages de contenu les plus courtes :');
for (const p of [...content].sort((a, b) => a.words - b.words).slice(0, 3))
  console.log(`  ${p.words} mots  ${p.path}`);
console.log(problems.length ? `\nPAS ENCORE : ${problems.length} point(s)` : '\nPRÊT');
for (const p of problems.sort()) console.log(`  - ${p}`);
process.exitCode = problems.length ? 1 : 0;
