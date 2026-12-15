import type { ZodType } from 'zod';

/** Where the app keeps the site's JSON files between launches. */
export type TextStorage = {
  read: (key: string) => string | null;
  write: (key: string, text: string) => void;
};
export type FetchText = (key: string) => Promise<string>;

/** The saved copy, or null when there is none or it no longer matches the schema. */
export function readSaved<T>(storage: TextStorage, key: string, schema: ZodType<T>): T | null {
  try {
    const text = storage.read(key);
    return text === null ? null : schema.parse(JSON.parse(text));
  } catch {
    return null;
  }
}

/** Downloads a file and saves it, only once it is valid: a bad answer never replaces a good copy. */
export async function download<T>(
  storage: TextStorage,
  fetchText: FetchText,
  key: string,
  schema: ZodType<T>,
): Promise<T> {
  const text = await fetchText(key);
  const data = schema.parse(JSON.parse(text));
  storage.write(key, text);
  return data;
}
