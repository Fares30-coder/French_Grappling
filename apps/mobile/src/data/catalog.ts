import {
  type Graph,
  graphSchema,
  type PositionListItem,
  positionListSchema,
  type TechniqueDetail,
  type TechniqueListItem,
  techniqueDetailSchema,
  techniqueListSchema,
} from '@tatamap/shared';
import { Directory, File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';
import { download, type FetchText, readSaved, type TextStorage } from './offline';

// Same public files as the site (ADR 0006).
const BASE_URL = 'https://tatamap.fr/data/v1/';
const TIMEOUT_MS = 15_000;

const directory = new Directory(Paths.document, 'data-v1');
const fileOf = (key: string) => new File(directory, `${key.replaceAll('/', '--')}.json`);
const storage: TextStorage = {
  read: (key) => {
    const file = fileOf(key);
    return file.exists ? file.textSync() : null;
  },
  write: (key, text) => {
    directory.create({ intermediates: true, idempotent: true });
    const file = fileOf(key);
    if (!file.exists) file.create();
    file.write(text);
  },
};

const fetchText: FetchText = async (key) => {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${BASE_URL}${key}.json`, { signal: abort.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
};

const techniqueKey = (slug: string) => `techniques/${slug}`;

export type Catalog = {
  /** null until the list is known (saved copy or network). */
  techniques: TechniqueListItem[] | null;
  positions: PositionListItem[];
  graph: Graph | null;
  /** 'stale': the last refresh failed, the saved copy is shown. 'error': nothing to show. */
  status: 'loading' | 'ready' | 'stale' | 'error';
  /** Techniques whose steps are saved on the phone. */
  savedCount: number;
};

let state: Catalog = {
  techniques: null,
  positions: [],
  graph: null,
  status: 'loading',
  savedCount: 0,
};
const listeners = new Set<() => void>();
const update = (patch: Partial<Catalog>) => {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const countSaved = (techniques: TechniqueListItem[]) =>
  techniques.filter((t) => fileOf(techniqueKey(t.slug)).exists).length;

/** Shows the saved catalog at once, then refreshes it and every technique from the network. */
export async function refreshCatalog(): Promise<void> {
  if (!state.techniques) {
    const techniques = readSaved(storage, 'techniques', techniqueListSchema)?.techniques ?? null;
    const positions = readSaved(storage, 'positions', positionListSchema)?.positions ?? [];
    const graph = readSaved(storage, 'graph', graphSchema);
    update({ techniques, positions, graph, savedCount: techniques ? countSaved(techniques) : 0 });
  }
  update({ status: 'loading' });
  try {
    const [{ techniques }, { positions }, graph] = await Promise.all([
      download(storage, fetchText, 'techniques', techniqueListSchema),
      download(storage, fetchText, 'positions', positionListSchema),
      download(storage, fetchText, 'graph', graphSchema),
    ]);
    update({ techniques, positions, graph, savedCount: countSaved(techniques) });
    // One at a time (about 6 kB each): never in the way of the technique being opened.
    for (const { slug } of techniques) {
      await download(storage, fetchText, techniqueKey(slug), techniqueDetailSchema);
      update({ savedCount: countSaved(techniques) });
    }
    update({ status: 'ready' });
  } catch {
    update({ status: state.techniques ? 'stale' : 'error' });
  }
}

export const useCatalog = (): Catalog => useSyncExternalStore(subscribe, () => state);

/** The saved copy only: never waits for the network. */
export const readTechnique = (slug: string): TechniqueDetail | null =>
  readSaved(storage, techniqueKey(slug), techniqueDetailSchema);

/** A technique with its steps: the saved copy first, the network otherwise. */
export async function loadTechnique(slug: string): Promise<TechniqueDetail> {
  return (
    readTechnique(slug) ??
    (await download(storage, fetchText, techniqueKey(slug), techniqueDetailSchema))
  );
}
