import { LEVEL_BELTS, type Level } from '@tatamap/shared';

export const beltLabel = (level: Level): string => LEVEL_BELTS[level].label;

/** A small belt with its black bar (decorative: the label is always written next to it). */
export function BeltMark({ level, size = 'sm' }: { level: Level; size?: 'sm' | 'lg' }) {
  const large = size === 'lg';
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 overflow-hidden rounded-[2px] ring-1 ring-current ${large ? 'h-4 w-[72px]' : 'h-3 w-[52px]'}`}
    >
      <span className="flex-1" style={{ backgroundColor: LEVEL_BELTS[level].color }} />
      <span className={`bg-black ${large ? 'w-[22px]' : 'w-4'}`} />
    </span>
  );
}

/** Belt and its name, side by side. */
export function Belt({ level, size = 'sm' }: { level: Level; size?: 'sm' | 'lg' }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BeltMark level={level} size={size} />
      {beltLabel(level)}
    </span>
  );
}
