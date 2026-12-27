import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const git = promisify(execFile);

/**
 * Day of the last commit (YYYY-MM-DD) of each technique file of the content repo, for the
 * sitemap's <lastmod>. The database cannot tell: CI imports everything into a fresh one.
 * No date rather than a wrong one: a slug is left out when the folder is not a git clone, when the
 * clone is shallow (every file would get the date of the latest commit) or when it has no commit.
 */
export async function techniqueDates(
  contentDir: string,
  slugs: ReadonlyArray<string>,
): Promise<Map<string, string>> {
  const run = async (...args: string[]) =>
    (await git('git', ['-C', contentDir, ...args])).stdout.trim();
  const dates = new Map<string, string>();
  const shallow = await run('rev-parse', '--is-shallow-repository').catch(() => 'true');
  if (shallow !== 'false') return dates;
  for (const slug of slugs) {
    const day = await run('log', '-1', '--format=%cs', '--', `techniques/${slug}.json`);
    if (day) dates.set(slug, day);
  }
  return dates;
}
