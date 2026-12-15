import type { Level } from '@tatamap/shared';

/** The belt a technique is worked from: the level, in the vocabulary of the mat. */
const BELTS: Record<Level, { label: string; color: string }> = {
  beginner: { label: 'Ceinture blanche', color: '#ededE8' },
  intermediate: { label: 'Ceinture bleue', color: '#2457b8' },
  advanced: { label: 'Ceinture violette', color: '#6b3fa0' },
};

export const beltLabel = (level: Level): string => BELTS[level].label;

/** A small belt with its black bar (decorative: the label is always written next to it). */
export function BeltMark({ level, size = 'sm' }: { level: Level; size?: 'sm' | 'lg' }) {
  const large = size === 'lg';
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 overflow-hidden rounded-[2px] ring-1 ring-current ${large ? 'h-4 w-[72px]' : 'h-3 w-[52px]'}`}
    >
      <span className="flex-1" style={{ backgroundColor: BELTS[level].color }} />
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
