import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { download, readSaved, type TextStorage } from './offline';

const schema = z.object({ n: z.number() });
const memory = (files: Record<string, string> = {}): TextStorage => ({
  read: (key) => files[key] ?? null,
  write: (key, text) => {
    files[key] = text;
  },
});

describe('offline data', () => {
  it('reads back what was downloaded', async () => {
    const storage = memory();
    await download(storage, async () => '{"n":1}', 'a', schema);
    expect(readSaved(storage, 'a', schema)).toEqual({ n: 1 });
  });

  it('keeps the saved copy when the network or the answer is bad', async () => {
    const storage = memory({ a: '{"n":1}' });
    const offline = async () => {
      throw new Error('offline');
    };
    await expect(download(storage, offline, 'a', schema)).rejects.toThrow('offline');
    await expect(download(storage, async () => '<html>', 'a', schema)).rejects.toThrow();
    await expect(download(storage, async () => '{"n":"x"}', 'a', schema)).rejects.toThrow();
    expect(readSaved(storage, 'a', schema)).toEqual({ n: 1 });
  });

  it('ignores a missing, truncated or outdated copy', () => {
    const storage = memory({ cut: '{"n":', old: '{"m":1}' });
    for (const key of ['none', 'cut', 'old']) expect(readSaved(storage, key, schema)).toBeNull();
  });
});
