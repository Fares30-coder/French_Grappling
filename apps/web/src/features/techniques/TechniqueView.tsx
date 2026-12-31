import {
  CATEGORY_LABELS_FR,
  CATEGORY_PLURALS_FR,
  CHAIN_TYPE_LABELS_FR,
  GI_MODE_LABELS_FR,
  type TechniqueDetail,
  type TechniqueGuide,
} from '@tatamap/shared';
import { lazy, type ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { scoreOf } from '../../lib/score';
import { keepQuotes } from '../../lib/typography';
import { Belt, beltLabel } from '../../ui/Belt';
import { buttonClass } from '../../ui/button';
import { FightersLegend } from '../../ui/FightersLegend';
import { RouteLine } from '../../ui/RouteLine';
import { ScorePanel } from '../../ui/Score';
import { InlineAd } from '../ads/AdRail';
import { GuideIntro, GuideReactionsAndSafety } from './TechniqueGuideSections';

// three.js is loaded with the viewer, after the text: it never weighs on the first paint.
const TechniqueViewer = lazy(() =>
  import('../viewer/TechniqueViewer').then((m) => ({ default: m.TechniqueViewer })),
);

const SPEEDS = [0.5, 1, 1.5] as const;
type Speed = (typeof SPEEDS)[number];
const speedLabel = (s: Speed) => `${String(s).replace('.', ',')}×`;

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const iconButton = `inline-flex size-11 items-center justify-center rounded-md border-[1.5px] border-line-strong text-ink hover:border-line-stronger disabled:opacity-40 ${focusRing}`;

function Icon({ children, filled = false }: { children: ReactNode; filled?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

function ListSection({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: 'good' | 'bad';
}) {
  if (items.length === 0) return null;
  const good = tone === 'good';
  return (
    <section className={`border-t-[3px] pt-3.5 ${good ? 'border-accent' : 'border-opponent'}`}>
      <h2
        className={`m-0 mb-3 font-display text-[28px] font-bold ${good ? 'text-accent-bright' : 'text-opponent-bright'}`}
      >
        {title}
      </h2>
      <ul className="m-0 flex list-disc flex-col gap-2.5 py-0 pr-0 pl-[18px] text-base leading-relaxed">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

type TechniqueViewProps = {
  technique: TechniqueDetail;
  /** Long text; absent in the admin preview, which does not edit it. */
  guide?: TechniqueGuide | null;
  /** Step shown first (0-based), e.g. from `?etape=` in the URL. */
  initialStep?: number;
  /** Called when the user picks a step (not on playback), to mirror it in the URL. */
  onStepPicked?: (index: number) => void;
};

/**
 * The body of the public technique page. Presentational (the technique comes in props), so the
 * admin preview renders exactly what the public page will show.
 */
export function TechniqueView({
  technique: data,
  guide = null,
  initialStep = 0,
  onStepPicked,
}: TechniqueViewProps) {
  const lastStep = data.steps.length - 1;
  const [stepIndex, setStepIndex] = useState(() => Math.min(Math.max(initialStep, 0), lastStep));
  // A deep link to a step opens paused on it; otherwise the technique plays.
  const [playing, setPlaying] = useState(initialStep === 0);
  const [speed, setSpeed] = useState<Speed>(1);
  const [cameraKey, setCameraKey] = useState(0);
  const viewerRef = useRef<HTMLElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const canFullscreen = typeof document !== 'undefined' && document.fullscreenEnabled;

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === viewerRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const goToStep = (index: number) => {
    const next = Math.min(Math.max(index, 0), lastStep);
    setPlaying(false);
    setStepIndex(next);
    onStepPicked?.(next);
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void viewerRef.current?.requestFullscreen();
  };

  const currentStep = data.steps[stepIndex];

  return (
    <main className="flex flex-col gap-1.5 bg-ground text-ink">
      <header className="flex flex-col gap-5 bg-field px-4 py-6 text-field-ink md:px-12 md:py-9">
        <nav aria-label="Fil d'Ariane" className="text-sm">
          <Link to="/bibliotheque" className={`rounded text-inherit ${focusRing}`}>
            Bibliothèque
          </Link>
          {' / '}
          <Link
            to={`/bibliotheque?categorie=${data.category}`}
            className={`rounded text-inherit ${focusRing}`}
          >
            {CATEGORY_PLURALS_FR[data.category]}
          </Link>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <h1 className="m-0 font-display text-[52px] leading-[0.88] md:text-[80px]">
            {keepQuotes(data.name)}
          </h1>
          <ScorePanel score={scoreOf(data)} />
        </div>
        <p className="m-0 flex flex-wrap items-center gap-x-7 gap-y-2 text-base font-bold">
          <Belt level={data.level} size="lg" />
          <span>{GI_MODE_LABELS_FR[data.gi]}</span>
        </p>
        <RouteLine
          size="lg"
          tone="field"
          className="mt-1"
          from={
            <Link
              to={`/positions/${data.startPosition.slug}`}
              className={`rounded text-inherit no-underline hover:underline ${focusRing}`}
            >
              {data.startPosition.name}
            </Link>
          }
          to={
            data.endPosition && (
              <Link
                to={`/positions/${data.endPosition.slug}`}
                className={`rounded text-inherit no-underline hover:underline ${focusRing}`}
              >
                {data.endPosition.name}
              </Link>
            )
          }
        />
      </header>

      <div className="flex flex-col gap-12 px-4 py-6 md:px-12 md:py-9">
        <div className="flex flex-wrap items-start gap-6">
          <section
            ref={viewerRef}
            aria-label="Animation 3D"
            className={`flex min-w-0 flex-[2_1_560px] flex-col gap-3.5 ${
              // Wide screens: the viewer stays in sight while the steps' texts scroll by.
              fullscreen ? 'h-dvh bg-ground' : 'lg:sticky lg:top-4'
            }`}
          >
            <div
              className={`relative overflow-hidden bg-field text-field-ink ${fullscreen ? 'min-h-0 flex-1' : 'aspect-[4/3] rounded-md sm:aspect-video'}`}
            >
              <Suspense fallback={null}>
                <TechniqueViewer
                  className="absolute inset-0"
                  dojo
                  steps={data.steps}
                  stepIndex={stepIndex}
                  playing={playing}
                  speed={speed}
                  onStepChange={setStepIndex}
                  cameraKey={cameraKey}
                  followStepCamera
                />
              </Suspense>
              <FightersLegend />
              <span className="pointer-events-none absolute top-3 right-4 text-sm font-bold tabular-nums">
                Étape {stepIndex + 1} sur {data.steps.length}
              </span>
            </div>

            <div className={`flex flex-col gap-3.5 ${fullscreen ? 'px-4 pb-4 md:px-5' : ''}`}>
              <div className="flex gap-1">
                {data.steps.map((step, i) => (
                  <button
                    key={step.order}
                    type="button"
                    aria-label={`Étape ${step.order} : ${step.title}`}
                    aria-current={i === stepIndex ? 'step' : undefined}
                    onClick={() => goToStep(i)}
                    className={`group flex h-6 flex-1 items-center rounded ${focusRing}`}
                  >
                    <span
                      className={`h-[5px] w-full transition-colors ${
                        i < stepIndex
                          ? 'bg-ink-faint'
                          : i === stepIndex
                            ? 'bg-brand'
                            : 'bg-line-strong group-hover:bg-line-stronger'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  aria-label="Étape précédente"
                  className={iconButton}
                  disabled={stepIndex === 0}
                  onClick={() => goToStep(stepIndex - 1)}
                >
                  <Icon>
                    <path d="M6 5v14M19 5l-9 7 9 7z" />
                  </Icon>
                </button>
                <button
                  type="button"
                  aria-label={playing ? 'Pause' : 'Lecture'}
                  className={`inline-flex size-13 items-center justify-center rounded-full bg-ink text-ground hover:bg-ink-soft ${focusRing}`}
                  onClick={() => setPlaying((p) => !p)}
                >
                  {playing ? (
                    <Icon filled>
                      <rect x="6" y="5" width="4" height="14" rx="1" />
                      <rect x="14" y="5" width="4" height="14" rx="1" />
                    </Icon>
                  ) : (
                    <Icon filled>
                      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z" />
                    </Icon>
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Étape suivante"
                  className={iconButton}
                  disabled={stepIndex === lastStep}
                  onClick={() => goToStep(stepIndex + 1)}
                >
                  <Icon>
                    <path d="M18 5v14M5 5l9 7-9 7z" />
                  </Icon>
                </button>
                <fieldset className="m-0 ml-1 flex overflow-hidden rounded-md border-[1.5px] border-line-strong p-0">
                  <legend className="sr-only">Vitesse</legend>
                  {SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={s === speed}
                      onClick={() => setSpeed(s)}
                      className={`h-11 min-w-11 text-sm sm:min-w-13 ${focusRing} ${
                        s === speed
                          ? 'bg-ink font-bold text-ground'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {speedLabel(s)}
                    </button>
                  ))}
                </fieldset>
                <div className="ml-auto flex gap-2.5">
                  <button
                    type="button"
                    aria-label="Recentrer la caméra"
                    className={buttonClass('secondary', 'px-3 text-sm sm:px-3.5')}
                    onClick={() => setCameraKey((k) => k + 1)}
                  >
                    <Icon>
                      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                      <path d="M3 3v5h5" />
                    </Icon>
                    <span className="hidden sm:inline">Recentrer</span>
                  </button>
                  {canFullscreen && (
                    <button
                      type="button"
                      aria-label={fullscreen ? 'Quitter le plein écran' : 'Plein écran'}
                      aria-pressed={fullscreen}
                      className={iconButton}
                      onClick={toggleFullscreen}
                    >
                      <Icon>
                        {fullscreen ? (
                          <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
                        ) : (
                          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                        )}
                      </Icon>
                    </button>
                  )}
                </div>
              </div>
              {fullscreen && currentStep && (
                <p className="m-0 text-lg">
                  <span className="font-bold text-brand tabular-nums">{currentStep.order}.</span>{' '}
                  {currentStep.title}
                </p>
              )}
            </div>
          </section>

          <section
            aria-labelledby="etapes"
            className="flex min-w-0 flex-[1_1_300px] flex-col gap-2.5"
          >
            <h2 id="etapes" className="m-0 mb-1 font-display text-[28px] font-bold">
              Étapes
            </h2>
            <ol className="m-0 flex list-none flex-col border-b border-line p-0">
              {data.steps.map((step, i) => {
                const current = i === stepIndex;
                return (
                  <li
                    key={step.order}
                    className={current ? 'border-t-2 border-brand' : 'border-t border-line'}
                  >
                    <button
                      type="button"
                      aria-current={current ? 'step' : undefined}
                      onClick={() => goToStep(i)}
                      className={`flex w-full gap-3 pt-3 text-left text-[15px] leading-snug ${
                        step.text ? 'pb-1.5' : 'pb-3'
                      } ${focusRing} ${current ? 'text-ink' : 'text-ink-soft hover:text-ink'}`}
                    >
                      <span
                        className={`w-5 shrink-0 text-right tabular-nums ${
                          current ? 'font-extrabold text-brand' : 'text-ink-muted'
                        }`}
                      >
                        {step.order}
                      </span>
                      <span className="font-bold">{step.title}</span>
                    </button>
                    {/* Every step's text is on the page (readers and search engines), not only the
                      current one's. */}
                    {step.text && (
                      <p
                        className={`m-0 pb-3 pl-8 text-[15px] leading-relaxed ${
                          current ? 'text-ink-soft' : 'text-ink-muted'
                        }`}
                      >
                        {step.text}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        {guide && <GuideIntro guide={guide} />}

        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-10">
          <ListSection title="Points clés" items={data.keyPoints} tone="good" />
          <ListSection title="Erreurs fréquentes" items={data.commonMistakes} tone="bad" />
        </div>

        {guide && <GuideReactionsAndSafety guide={guide} />}

        <InlineAd key={data.slug} />

        {data.chains.length > 0 && (
          <section aria-labelledby="enchainements" className="flex flex-col gap-3">
            <h2 id="enchainements" className="m-0 font-display text-[28px] font-bold">
              Enchaînements
            </h2>
            <ul className="m-0 flex list-none flex-col border-b border-line p-0">
              {data.chains.map((chain) => (
                <li key={`${chain.type}-${chain.technique.slug}`} className="border-t border-line">
                  <Link
                    to={`/techniques/${chain.technique.slug}`}
                    className={`grid gap-x-6 gap-y-1.5 py-3.5 text-ink no-underline md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center ${focusRing} group`}
                  >
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm text-ink-muted">
                        {CHAIN_TYPE_LABELS_FR[chain.type]}
                      </span>
                      <span className="text-[17px] font-bold group-hover:underline">
                        {chain.technique.name}
                      </span>
                    </span>
                    <span className="text-sm text-ink-muted">
                      <span
                        className={
                          chain.technique.category === 'submission'
                            ? 'text-opponent-bright'
                            : 'text-accent-bright'
                        }
                      >
                        {CATEGORY_LABELS_FR[chain.technique.category]}
                      </span>
                      , {beltLabel(chain.technique.level).toLowerCase()}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
