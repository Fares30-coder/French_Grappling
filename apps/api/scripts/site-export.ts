// Usage: pnpm site:export [outDir]
// Writes the published content from the database (DATABASE_URL) as static JSON files, by default
// into apps/web/dist/data/v1 (run it after the web build, which empties dist/). ADR 0006 D2.
// Then prerenders the public pages and writes sitemap.xml into dist/ (two levels above outDir).
import 'dotenv/config';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { legalValue } from '@tatamap/shared';
import { createPrisma } from '../src/db';
import { exportSite, writePrerenderedSite } from '../src/site/site-export';

const SITE_ORIGIN = process.env.SITE_ORIGIN ?? 'https://tatamap.fr';
const REPO_ROOT = fileURLToPath(new URL('../../..', import.meta.url));

// The variables of the web build (apps/web/src/legal.ts): both must get the same values.
const env = process.env;
const LEGAL = {
  name: legalValue(env.VITE_LEGAL_NAME),
  status: legalValue(env.VITE_LEGAL_STATUS),
  siret: legalValue(env.VITE_LEGAL_SIRET),
  address: legalValue(env.VITE_LEGAL_ADDRESS),
  email: legalValue(env.VITE_LEGAL_EMAIL),
  director: legalValue(env.VITE_LEGAL_DIRECTOR),
};

/** Name, code and Zod issue paths only: messages can quote private content. */
function describeError(error: unknown): string {
  if (!(error instanceof Error)) return 'Unknown error';
  const { code, issues } = error as { code?: unknown; issues?: { path?: unknown[] }[] };
  const paths = Array.isArray(issues) ? issues.map((i) => (i.path ?? []).join('.')) : [];
  return [error.name, typeof code === 'string' ? code : '', ...paths.slice(0, 20)]
    .filter(Boolean)
    .join(' ');
}

async function main(): Promise<void> {
  const outDir = resolve(REPO_ROOT, process.argv[2] ?? 'apps/web/dist/data/v1');
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is required');
  const prisma = createPrisma(databaseUrl);
  try {
    const result = await exportSite(prisma, outDir);
    // Not resolveContentDir: CI exports the seeded database without any content repo (no dates then).
    const contentDir = resolve(REPO_ROOT, env.CONTENT_DIR?.trim() || 'content');
    const pages = await writePrerenderedSite(
      resolve(outDir, '../..'),
      { origin: SITE_ORIGIN, legal: LEGAL, adsense: Boolean(env.VITE_ADSENSE_CLIENT) },
      contentDir,
    );
    // Counters only: the CI logs must not carry content.
    console.log(
      `Exported ${result.techniques} techniques, ${result.positions} positions, ${result.tags} tags to ${outDir}, ${pages} prerendered pages`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(describeError(error));
  process.exitCode = 1;
});
