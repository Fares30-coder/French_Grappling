import type { TechniqueListItem } from '@tatamap/shared';

export type PositionGroup = { slug: string; name: string; techniques: TechniqueListItem[] };

/** The techniques grouped by start position, the busiest positions first. */
export function byStartPosition(techniques: readonly TechniqueListItem[]): PositionGroup[] {
  const groups = new Map<string, PositionGroup>();
  for (const t of techniques) {
    const group = groups.get(t.startPosition.slug) ?? {
      slug: t.startPosition.slug,
      name: t.startPosition.name,
      techniques: [],
    };
    group.techniques.push(t);
    groups.set(group.slug, group);
  }
  return [...groups.values()].sort(
    (a, b) => b.techniques.length - a.techniques.length || a.name.localeCompare(b.name, 'fr'),
  );
}
