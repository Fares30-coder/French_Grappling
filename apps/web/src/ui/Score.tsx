import type { Score } from '../lib/score';

/** Corner badge of a library thumbnail, in its mat's colors: "+2" like a scoreboard, or "Soumission". */
export function ScoreChip({ score }: { score: Score }) {
  if (score.kind === 'none') return null;
  if (score.kind === 'submission') {
    return (
      <span className="absolute top-3 left-3 rounded bg-field-ink px-2.5 py-1 text-[15px] font-bold text-field">
        Soumission
      </span>
    );
  }
  return (
    <span className="absolute top-3 left-3 rounded bg-field-ink px-2.5 py-0.5 font-display text-2xl leading-tight text-field tabular-nums">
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
    <div className="flex items-stretch overflow-hidden rounded-md border-[1.5px] border-field-ink">
      <div className="flex flex-col justify-center gap-0.5 px-4 py-2 text-[13px] font-medium">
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
        <span className="flex items-center bg-field-ink px-4 text-base font-bold text-field">
          Soumission
        </span>
      ) : (
        <span className="flex items-center bg-field-ink px-4 font-display text-[44px] leading-none text-field tabular-nums">
          +{score.points}
          <span className="sr-only"> points</span>
        </span>
      )}
    </div>
  );
}
