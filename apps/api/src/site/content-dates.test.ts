import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { techniqueDates } from './content-dates';

const root = mkdtempSync(join(tmpdir(), 'tatamap-dates-'));
const repo = join(root, 'repo');

function commit(file: string, date: string) {
  writeFileSync(join(repo, 'techniques', file), date);
  const env = { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date };
  const id = ['-c', 'user.name=test', '-c', 'user.email=test@example.org'];
  execFileSync('git', ['-C', repo, 'add', '.'], { env });
  execFileSync(
    'git',
    ['-C', repo, ...id, '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', file],
    {
      env,
    },
  );
}

beforeAll(() => {
  mkdirSync(join(repo, 'techniques'), { recursive: true });
  execFileSync('git', ['init', '-q', repo]);
  commit('ciseau.json', '2026-11-18T12:00:00Z');
  commit('kimura.json', '2026-12-25T12:00:00Z');
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe('techniqueDates', () => {
  it('gives each technique the day of its own last commit', async () => {
    const dates = await techniqueDates(repo, ['ciseau', 'kimura', 'unknown']);
    expect([...dates]).toEqual([
      ['ciseau', '2026-11-18'],
      ['kimura', '2026-12-25'],
    ]);
  });

  it('gives no date from a shallow clone or outside a git repo', async () => {
    const shallow = join(root, 'shallow');
    execFileSync('git', ['clone', '-q', '--depth', '1', `file://${repo}`, shallow]);
    expect((await techniqueDates(shallow, ['ciseau'])).size).toBe(0);
    expect((await techniqueDates(join(root, 'missing'), ['ciseau'])).size).toBe(0);
  });
});
