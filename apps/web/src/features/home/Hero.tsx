import { APP_STORE_URL } from '@tatamap/shared';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { twoLines } from '../../lib/typography';
import { useMediaQuery } from '../../lib/use-media-query';
import { useOnScreen } from '../../lib/use-on-screen';
import type { PositionGroup } from '../library/by-position';
import { useTechnique } from '../techniques/use-technique';
import type { ViewerStep } from '../viewer/TechniqueViewer';

// three.js loads after the text: the scene never delays the first paint.
const TechniqueViewer = lazy(() =>
  import('../viewer/TechniqueViewer').then((m) => ({ default: m.TechniqueViewer })),
);

const OFFSET_WIDE = [0.06, 0.01] as const;
const OFFSET_TALL = [0, -0.04] as const;

const focusRing =
  'focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-current';

/**
 * The first screen is a mat. The position's name is printed on it, the fighters move over the
 * letters, and the bottom bar changes position: another name and technique.
 */
export function Hero({
  groups,
  count,
}: {
  groups: readonly PositionGroup[];
  count: number | undefined;
}) {
  const ref = useRef<HTMLElement>(null);
  const [picked, setPicked] = useState(0);
  const group = groups[picked];
  // A sweep shows the most movement; the catalog may have none from this position.
  const technique = group?.techniques.find((t) => t.category === 'sweep') ?? group?.techniques[0];
  const { data } = useTechnique(technique?.slug ?? '', { enabled: technique !== undefined });

  // The previous fighters stay until the next technique has loaded: no empty mat in between.
  const [shown, setShown] = useState<ViewerStep[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  useEffect(() => {
    if (!data) return;
    setShown(data.steps.map((s) => ({ pose: s.pose, transitionMs: s.transitionMs })));
    setStepIndex(0);
  }, [data]);

  const canHover = useMediaQuery('(hover: hover)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const wide = useMediaQuery('(min-width: 768px)');
  const onScreen = useOnScreen(ref);
  const step = data?.steps[stepIndex];

  return (
    <section
      ref={ref}
      className="relative flex h-(--hero-height) flex-col justify-end overflow-hidden bg-field text-field-ink  xl:-mr-[300px]"
    >
      {group && (
        <p
          aria-hidden="true"
          className="absolute inset-x-0 top-[3%] m-0 flex flex-col px-3 font-display text-[min(27vw,36svh)] leading-[0.8] tracking-[-0.02em] select-none max-md:top-[4%] max-md:text-[31vw] md:px-10"
        >
          {twoLines(group.name).map((line, i) => (
            <span key={line} className={i === 1 ? 'self-end' : ''}>
              {line}
            </span>
          ))}
        </p>
      )}

      {shown.length > 0 && (
        <Suspense fallback={null}>
          <TechniqueViewer
            className="absolute inset-0"
            dojo
            steps={shown}
            stepIndex={stepIndex}
            onStepChange={setStepIndex}
            playing={!reducedMotion && onScreen}
            // On touch screens a drag must scroll the page.
            interactive={canHover}
            zoomable={false}
            offset={wide ? OFFSET_WIDE : OFFSET_TALL}
            framingMargin={wide ? 1 : 0.72}
            followStepCamera
          />
        </Suspense>
      )}

      {/* Over the scene, but the mouse still turns it: only the controls take the pointer. */}
      <div className="pointer-events-none relative flex flex-col gap-5 px-4 pb-4 md:gap-7 md:px-12 md:pb-8">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div className="flex flex-col gap-4">
            <h1 className="m-0 font-display text-[30px] leading-none md:text-[40px]">
              Le jiu-jitsu brésilien en&nbsp;3D, expliqué en&nbsp;français
            </h1>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/bibliotheque"
                className={`pointer-events-auto inline-flex min-h-12 items-center rounded-full bg-field-ink px-4 md:px-6 font-bold text-field no-underline ${focusRing}`}
              >
                {count ? `Voir les ${count} techniques` : 'Voir les techniques'}
              </Link>
              <a
                href={APP_STORE_URL}
                className={`pointer-events-auto relative inline-flex min-h-12 items-center rounded-full border-2 border-field-ink px-4 md:px-6 font-bold text-field-ink no-underline ${focusRing}`}
              >
                {/* Phones: short label, so both buttons stay on one row above the position bar. */}
                <span className="whitespace-pre max-md:sr-only">Télécharger sur l'</span>App Store
              </a>
            </div>
          </div>
          {data && step && (
            <p className="m-0 hidden max-w-[24em] flex-col text-right text-[15px] leading-snug md:flex">
              <Link
                to={`/techniques/${data.slug}`}
                className={`pointer-events-auto self-end rounded text-lg font-bold text-inherit underline-offset-4 hover:underline ${focusRing}`}
              >
                {data.name}
              </Link>
              <span>{step.title}</span>
            </p>
          )}
        </div>
        {/* Kept empty while the catalog loads: the title above does not move. */}
        <fieldset className="pointer-events-auto m-0 flex min-h-14 gap-1.5 border-0 p-0">
          <legend className="sr-only">Position de départ</legend>
          {groups.map((g, i) => (
            <button
              key={g.slug}
              type="button"
              aria-pressed={i === picked}
              onClick={() => setPicked(i)}
              className={`flex min-h-14 min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-md px-3 text-left transition-colors md:px-5 ${
                i === picked
                  ? 'bg-field-ink text-field'
                  : 'bg-ground/35 text-field-ink hover:bg-ground/55'
              } ${focusRing}`}
            >
              <span className="font-display text-base leading-none md:text-2xl">{g.name}</span>
              <span className="text-sm font-bold tabular-nums max-sm:hidden">
                {g.techniques.length}
                <span className="sr-only"> techniques</span>
              </span>
            </button>
          ))}
        </fieldset>
      </div>
    </section>
  );
}
