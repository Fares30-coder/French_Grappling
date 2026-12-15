import type { TechniqueListItem } from '@tatamap/shared';
import { Directory, File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';
import { imageBase64, previewFileName } from './preview-file';

// The techniques' 3D previews, drawn once on the phone (PreviewRenderer) and kept as image files.
// In the cache folder: the system may clear it, and they are then drawn again, without network.
const directory = new Directory(Paths.cache, 'previews');
/** File name → uri, or null when that preview could not be drawn (tried again at next launch). */
const known = new Map<string, string | null>();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const names = new WeakMap<TechniqueListItem, string>();
function nameOf(technique: TechniqueListItem): string {
  const name = names.get(technique) ?? previewFileName(technique.slug, technique.preview);
  names.set(technique, name);
  return name;
}

/** undefined: still to draw. */
function find(name: string): string | null | undefined {
  if (!known.has(name)) {
    const file = new File(directory, name);
    if (file.exists) known.set(name, file.uri);
  }
  return known.get(name);
}

const settle = (name: string, uri: string | null) => {
  known.set(name, uri);
  for (const listener of listeners) listener();
};

export const usePreview = (technique: TechniqueListItem): string | null =>
  useSyncExternalStore(subscribe, () => find(nameOf(technique)) ?? null);

/** The next technique without a preview, in the order of the list. */
export const useNextPreview = (techniques: TechniqueListItem[]): TechniqueListItem | undefined =>
  useSyncExternalStore(subscribe, () => techniques.find((t) => find(nameOf(t)) === undefined));

export function savePreview(technique: TechniqueListItem, dataUrl: string): void {
  const name = nameOf(technique);
  const base64 = imageBase64(dataUrl);
  if (!base64) {
    settle(name, null);
    return;
  }
  try {
    directory.create({ intermediates: true, idempotent: true });
    // The preview of this technique's previous pose.
    for (const old of directory.list())
      if (old instanceof File && old.name.startsWith(`${technique.slug}--`)) old.delete();
    const file = new File(directory, name);
    file.create();
    file.write(base64, { encoding: 'base64' });
    settle(name, file.uri);
  } catch {
    settle(name, null); // e.g. storage full
  }
}

export const skipPreview = (technique: TechniqueListItem): void => settle(nameOf(technique), null);
