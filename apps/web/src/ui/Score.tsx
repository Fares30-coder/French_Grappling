import type { Score } from '../lib/score';

/** Corner badge of a library thumbnail: "+2" like a scoreboard, or "Soumission". */
export function ScoreChip({ score }: { score: Score }) {
  if (score.kind === 'none') return null;
  if (score.kind === 'submission') {
    return (
      <span className="absolute top-3 left-3 rounded bg-opponent px-2.5 py-1 text-[15px] font-bold text-[#1a0a04]">
        Soumission
      </span>
    );
  }
  return (
    <span className="absolute top-3 left-3 rounded bg-accent px-2.5 py-0.5 font-display text-2xl leading-tight text-on-accent tabular-nums">
      +{score.points}
      <span className="sr-only"> points : {score.label.toLowerCase()}</span>
    </span>
  );
}

/** The score beside a technique's title: what it earns, and the big number. */
export function ScorePanel({ score }: { score: Score }) {
  if (score.kind === 'none') return null;
  const submission = score.kind === 'submission';
  return (
    <div className="flex items-stretch overflow-hidden rounded-md border-[1.5px] border-line">
      <div className="flex flex-col justify-center gap-0.5 px-4 py-2 text-[13px] text-ink-muted">
        {submission ? (
          <>
            <span>Pas de points</span>
            <span>le combat s'arrête</span>
          </>
        ) : (
          <>
            <span>{score.label}</span>
            {score.next && <span>{score.next}</span>}
          </>
        )}
      </div>
      {submission ? (
        <span className="flex items-center bg-opponent px-4 text-base font-bold text-[#1a0a04]">
          Soumission
        </span>
      ) : (
        <span className="flex items-center bg-accent px-4 font-display text-[44px] leading-none text-on-accent tabular-nums">
          +{score.points}
          <span className="sr-only"> points</span>
        </span>
      )}
    </div>
  );
}
