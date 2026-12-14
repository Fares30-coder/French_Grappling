import type { TechniqueListItem } from '@tatamap/shared';
import { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { CONTACT_EMAIL, DEMO_TECHNIQUE_SLUG } from '../../config';
import { buttonClass } from '../../ui/button';
import { FightersLegend } from '../../ui/FightersLegend';
import { RouteLine } from '../../ui/RouteLine';
import { useTechniqueList } from '../library/use-catalog';
import { useTechnique } from '../techniques/use-technique';
import { PUBLIC_SCENE } from '../viewer/theme';

// three.js loads after the text: the demo never delays the first paint.
const TechniqueViewer = lazy(() =>
  import('../viewer/TechniqueViewer').then((m) => ({ default: m.TechniqueViewer })),
);

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-bright';

const matches = (query: string): boolean =>
  typeof window !== 'undefined' && window.matchMedia(query).matches;

/** A technique looping in 3D. Orientable with a mouse; on touch screens a drag must scroll. */
function HeroDemo() {
  const { data } = useTechnique(DEMO_TECHNIQUE_SLUG);
  const [canHover] = useState(() => matches('(hover: hover)'));
  const [reducedMotion] = useState(() => matches('(prefers-reduced-motion: reduce)'));
  const steps = useMemo(
    () => data?.steps.map((s) => ({ pose: s.pose, transitionMs: s.transitionMs })) ?? [],
    [data],
  );

  return (
    <figure className="m-0 flex flex-col gap-3.5">
      <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-surface-sunken md:aspect-[16/7]">
        {steps.length > 0 && (
          <Suspense fallback={null}>
            <TechniqueViewer
              className="absolute inset-0"
              background={PUBLIC_SCENE.background}
              tatamiColor={PUBLIC_SCENE.tatami}
              steps={steps}
              stepIndex={0}
              playing={!reducedMotion}
              interactive={canHover}
              followStepCamera
            />
          </Suspense>
        )}
        <FightersLegend />
        {canHover && (
          <span className="pointer-events-none absolute right-4 bottom-3 text-sm text-ink-soft">
            Glisse pour tourner autour
          </span>
        )}
      </div>
      {data && (
        <figcaption className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link
            to={`/techniques/${data.slug}`}
            className={`rounded text-lg font-bold text-ink underline-offset-4 hover:underline ${focusRing}`}
          >
            {data.name}
          </Link>
          <RouteLine
            from={data.startPosition.name}
            to={data.endPosition?.name}
            className="max-w-[420px] flex-[1_1_260px]"
          />
        </figcaption>
      )}
    </figure>
  );
}

type Group = { slug: string; name: string; techniques: TechniqueListItem[] };

/** The techniques grouped by start position, the busiest positions first. */
function byStartPosition(techniques: TechniqueListItem[]): Group[] {
  const groups = new Map<string, Group>();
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

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

/** "Par où commencer": each start position and the techniques that leave it. */
function StartingPoints({ techniques }: { techniques: TechniqueListItem[] }) {
  return (
    <section aria-labelledby="debut" className="flex flex-col border-t-2 border-ink pt-5">
      <h2 id="debut" className="m-0 mb-2 font-display text-4xl">
        Par où commencer
      </h2>
      {byStartPosition(techniques).map((group) => (
        <div
          key={group.slug}
          className="grid gap-x-8 gap-y-3 border-b border-line py-5 md:grid-cols-[220px_minmax(0,1fr)]"
        >
          <div>
            <h3 className="m-0 font-display text-[28px] font-bold">
              <Link
                to={`/bibliotheque?position=${group.slug}`}
                className={`rounded text-ink no-underline hover:underline ${focusRing}`}
              >
                {group.name}
              </Link>
            </h3>
            <p className="m-0 mt-1 text-sm text-ink-muted">
              {plural(group.techniques.length, 'technique')}
            </p>
          </div>
          <ul className="m-0 flex list-none flex-wrap content-center gap-x-7 gap-y-2.5 p-0 text-base">
            {group.techniques.map((t) => (
              <li key={t.slug}>
                <Link
                  to={`/techniques/${t.slug}`}
                  className={`rounded text-ink no-underline hover:underline ${focusRing}`}
                >
                  {t.name}
                </Link>{' '}
                <span
                  className={`text-sm ${t.endPosition ? 'text-accent-bright' : 'text-opponent-bright'}`}
                >
                  {t.endPosition ? t.endPosition.name : 'soumission'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export function HomePage() {
  const list = useTechniqueList();
  const count = list.data?.techniques.length;

  return (
    <main className="mx-auto flex max-w-[1180px] flex-col gap-10 px-4 py-10 md:px-12 md:py-14">
      <title>Tatamap · Le jiu-jitsu en 3D et en français</title>
      <meta
        name="description"
        content="Techniques de jiu-jitsu brésilien et de grappling en français, décomposées étape par étape en 3D orientable, et la carte des positions qui les relie."
      />

      <section className="flex flex-col gap-5">
        <h1 className="m-0 max-w-[12em] font-display text-5xl leading-[0.95] md:text-[76px]">
          Le jiu-jitsu brésilien en 3D, expliqué en français
        </h1>
        <p className="m-0 max-w-[36em] text-lg leading-relaxed text-ink-muted md:text-[19px]">
          {count ? `${count} techniques` : 'Des techniques'} décomposées étape par étape, à regarder
          sous tous les angles, et la carte des positions qui les relie.
        </p>
        <div className="mt-1 flex flex-wrap gap-3">
          <Link to="/bibliotheque" className={buttonClass('primary')}>
            Ouvrir la bibliothèque
          </Link>
          <Link to="/carte" className={buttonClass('secondary')}>
            Voir la carte des positions
          </Link>
        </div>
      </section>

      <HeroDemo />

      {list.data && <StartingPoints techniques={list.data.techniques} />}

      <section aria-labelledby="clubs" className="flex flex-wrap items-baseline gap-x-12 gap-y-3">
        <h2 id="clubs" className="m-0 font-display text-[28px] font-bold">
          Tu donnes des cours ?
        </h2>
        <p className="m-0 max-w-[34em] flex-[1_1_360px] text-base leading-relaxed text-ink-muted">
          Projette une technique sur l'écran du dojo, mets-la en pause sur chaque étape, puis envoie
          le lien à tes élèves pour qu'ils la revoient chez eux.{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className={`rounded font-bold text-ink underline ${focusRing}`}
          >
            Écris-nous
          </a>
        </p>
      </section>
    </main>
  );
}
