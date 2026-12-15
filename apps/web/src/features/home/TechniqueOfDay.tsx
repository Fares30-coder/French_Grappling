import type { TechniqueListItem } from '@tatamap/shared';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { keepQuotes } from '../../lib/typography';
import { useMediaQuery } from '../../lib/use-media-query';
import { useOnScreen } from '../../lib/use-on-screen';
import { Belt } from '../../ui/Belt';
import { useTechnique } from '../techniques/use-technique';

const TechniqueViewer = lazy(() =>
  import('../viewer/TechniqueViewer').then((m) => ({ default: m.TechniqueViewer })),
);

/** The fighters stand beside the name, or under it on phones. */
const OFFSET_TALL = [0.12, 0.14] as const;
const OFFSET_WIDE = [0.22, 0.06] as const;

/** The block that changes every day: one technique playing, and where it leads. */
export function TechniqueOfDay({ technique }: { technique: TechniqueListItem }) {
  const ref = useRef<HTMLElement>(null);
  const onScreen = useOnScreen(ref, false);
  // The scene (and the full steps) load when the block first comes into view, then stay.
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (onScreen) setSeen(true);
  }, [onScreen]);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const wide = useMediaQuery('(min-width: 768px)');
  const { data } = useTechnique(technique.slug, { enabled: seen });
  const steps = useMemo(
    () => data?.steps.map((s) => ({ pose: s.pose, transitionMs: s.transitionMs })) ?? [],
    [data],
  );

  return (
    <section ref={ref} aria-labelledby="jour" className="mt-1.5">
      <Link
        to={`/techniques/${technique.slug}`}
        className="group relative flex min-h-[560px] flex-col justify-between gap-6 overflow-hidden bg-field px-4 py-8 text-field-ink no-underline focus-visible:outline-3 focus-visible:-outline-offset-6 focus-visible:outline-current md:min-h-[680px] md:px-12 md:py-12"
      >
        {steps.length > 0 && (
          <Suspense fallback={null}>
            <TechniqueViewer
              className="absolute inset-0"
              dojo
              steps={steps}
              stepIndex={0}
              playing={onScreen && !reducedMotion}
              interactive={false}
              offset={wide ? OFFSET_WIDE : OFFSET_TALL}
              framingMargin={1.15}
              followStepCamera
            />
          </Suspense>
        )}
        <h2 id="jour" className="relative m-0 flex flex-col gap-3">
          <span className="text-lg font-bold md:text-xl">La technique du jour</span>
          <span className="max-w-[6em] font-display text-[56px] leading-[0.92] group-hover:underline group-hover:decoration-4 group-hover:underline-offset-8 md:text-[96px]">
            {keepQuotes(technique.name)}
          </span>
        </h2>
        <span className="relative flex flex-wrap items-center gap-x-6 gap-y-2 text-base font-bold">
          <Belt level={technique.level} size="lg" />
          <span>{technique.stepCount} étapes</span>
          <span>{technique.endPosition?.name ?? 'Soumission'}</span>
        </span>
      </Link>
    </section>
  );
}
