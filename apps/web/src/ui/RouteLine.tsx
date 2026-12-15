import type { ReactNode } from 'react';

type RouteLineProps = {
  /** Start position (text or a link). */
  from: ReactNode;
  /** End position; absent for a submission, which ends on the opponent's color. */
  to?: ReactNode;
  size?: 'sm' | 'lg';
  /** 'field': in the ink of the colored mat it sits on. */
  tone?: 'fighter' | 'field';
  className?: string;
};

/**
 * A technique drawn as a path on the map: "Garde fermée ━━━● Montée". Green when it leads to a
 * position (me), orange when it ends in a submission (the opponent taps).
 */
export function RouteLine({
  from,
  to,
  size = 'sm',
  tone = 'fighter',
  className = '',
}: RouteLineProps) {
  const submission = to === undefined || to === null;
  const color = tone === 'field' ? 'bg-current' : submission ? 'bg-opponent' : 'bg-accent';
  const large = size === 'lg';
  return (
    <span
      className={`flex min-w-0 items-center ${large ? 'gap-3.5 text-lg font-bold' : 'gap-2.5 text-sm text-ink-muted'} ${className}`}
    >
      <span className="shrink-0">{from}</span>
      <span
        aria-hidden="true"
        className={`min-w-6 flex-1 ${large ? 'h-[3px]' : 'h-0.5'} ${color}`}
      />
      <span
        aria-hidden="true"
        className={`shrink-0 rounded-full ${large ? 'size-3.5' : 'size-2.5'} ${color}`}
      />
      <span className="sr-only">vers</span>
      <span className="shrink-0">{submission ? 'Soumission' : to}</span>
    </span>
  );
}
