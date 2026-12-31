import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  graphSchema,
  positionDetailSchema,
  techniqueDetailSchema,
  techniqueGuideResponseSchema,
  techniqueListSchema,
  techniqueSlugParamsSchema,
} from '@tatamap/shared';
import {
  findPositionsWithCounts,
  findPublicTags,
  findPublishedEdges,
  findPublishedGuide,
  findPublishedTechniques,
} from '../catalog/catalog-repository';
import {
  toGraph,
  toPositionDetail,
  toPositionList,
  toTagList,
  toTechniqueGuide,
  toTechniqueList,
} from '../catalog/to-catalog';
import type { PrismaClient } from '../generated/prisma/client';
import { findPublishedTechnique } from '../techniques/technique-repository';
import { toTechniqueDetail } from '../techniques/to-technique-detail';
import { techniqueDates } from './content-dates';
import { type PrerenderInput, prerenderPages, renderSitemap } from './prerender';

export type SiteExportResult = { techniques: number; positions: number; tags: number };

/**
 * Writes the public data as static JSON files (ADR 0006 D2): the same mappers as the public API
 * routes, so the files equal the responses (and are validated by the same Zod schemas). Only
 * published techniques are exported. `include` restricts the techniques (tests share a database).
 * `outDir` is the `data/v1` folder; its previous content is replaced.
 */
export async function exportSite(
  prisma: PrismaClient,
  outDir: string,
  include: (slug: string) => boolean = () => true,
): Promise<SiteExportResult> {
  const rows = (await findPublishedTechniques(prisma, {})).filter((r) => include(r.slug));
  const list = toTechniqueList(rows, undefined);
  const [positions, edges, tags] = await Promise.all([
    findPositionsWithCounts(prisma),
    findPublishedEdges(prisma),
    findPublicTags(prisma),
  ]);
  const publishedEdges = edges.filter((e) => include(e.slug));

  await rm(outDir, { recursive: true, force: true });
  await mkdir(join(outDir, 'techniques'), { recursive: true });
  await mkdir(join(outDir, 'guides'), { recursive: true });
  const write = (name: string, data: unknown) =>
    writeFile(join(outDir, name), `${JSON.stringify(data)}\n`);

  for (const item of list.techniques) {
    // The slug becomes a file name: refuse anything the slug rules would not allow.
    const { slug } = techniqueSlugParamsSchema.parse({ slug: item.slug });
    const row = await findPublishedTechnique(prisma, slug);
    if (!row) throw new Error(`Technique ${slug} is no longer published`);
    await write(`techniques/${slug}.json`, toTechniqueDetail(row));
    const guide = await findPublishedGuide(prisma, slug);
    if (!guide) throw new Error(`Technique ${slug} is no longer published`);
    await write(`guides/${slug}.json`, toTechniqueGuide(guide));
  }
  await mkdir(join(outDir, 'positions'), { recursive: true });
  for (const p of positions) {
    const { slug } = techniqueSlugParamsSchema.parse({ slug: p.slug });
    await write(`positions/${slug}.json`, toPositionDetail(p));
  }
  await write('techniques.json', list);
  await write('positions.json', toPositionList(positions));
  await write('graph.json', toGraph(positions, publishedEdges));
  await write('tags.json', toTagList(tags));
  return { techniques: list.techniques.length, positions: positions.length, tags: tags.length };
}

/** Copy of the empty index.html: the Worker serves it for the routes that are not prerendered. */
export const SHELL_FILE = '_shell.html';

/**
 * Writes the prerendered pages and sitemap.xml into `dist` from the JSON already exported into
 * `dist/data/v1`. Keeps the Vite index.html as `_shell.html` first (re-runnable: once index.html
 * is the prerendered home, the shell is the template). `contentDir`: clone of the content repo, for
 * the sitemap dates.
 */
export async function writePrerenderedSite(
  dist: string,
  site: Pick<PrerenderInput, 'origin' | 'legal' | 'adsense'>,
  contentDir: string,
): Promise<number> {
  const shellPath = join(dist, SHELL_FILE);
  const template = await readFile(shellPath, 'utf8').catch(() =>
    readFile(join(dist, 'index.html'), 'utf8'),
  );
  await writeFile(shellPath, template);
  const data = join(dist, 'data/v1');
  const json = async (name: string) =>
    JSON.parse(await readFile(join(data, name), 'utf8')) as unknown;
  const list = techniqueListSchema.parse(await json('techniques.json'));
  const graph = graphSchema.parse(await json('graph.json'));
  const details = await Promise.all(
    list.techniques.map(async (t) =>
      techniqueDetailSchema.parse(await json(`techniques/${t.slug}.json`)),
    ),
  );
  const guides = new Map(
    await Promise.all(
      list.techniques.map(
        async (t) =>
          [
            t.slug,
            techniqueGuideResponseSchema.parse(await json(`guides/${t.slug}.json`)).guide,
          ] as const,
      ),
    ),
  );
  const positions = await Promise.all(
    graph.nodes.map(async (p) =>
      positionDetailSchema.parse(await json(`positions/${p.slug}.json`)),
    ),
  );
  const pages = prerenderPages({ template, list, details, guides, positions, graph, ...site });
  await mkdir(join(dist, 'techniques'), { recursive: true });
  await mkdir(join(dist, 'positions'), { recursive: true });
  for (const [file, html] of pages) await writeFile(join(dist, file), html);
  const dates = await techniqueDates(
    contentDir,
    list.techniques.map((t) => t.slug),
  );
  await writeFile(join(dist, 'sitemap.xml'), renderSitemap(site.origin, list, positions, dates));
  return pages.size;
}
