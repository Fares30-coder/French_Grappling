import { useMemo, useState } from 'react';
import { CONTACT_EMAIL } from '../../config';
import { byStartPosition } from '../library/by-position';
import { useTechniqueList } from '../library/use-catalog';
import { Hero } from './Hero';
import { PositionMats } from './PositionMats';
import { TechniqueOfDay } from './TechniqueOfDay';
import { techniqueOfDay } from './technique-of-day';

export function HomePage() {
  const techniques = useTechniqueList().data?.techniques;
  const groups = useMemo(() => byStartPosition(techniques ?? []), [techniques]);
  const [today] = useState(() => new Date());
  const ofDay = techniques && techniqueOfDay(techniques, today);

  return (
    <main>
      <title>Tatamap · Le jiu-jitsu en 3D et en français</title>
      <meta
        name="description"
        content="Techniques de jiu-jitsu brésilien et de grappling en français, décomposées étape par étape en 3D orientable, et la carte des positions qui les relie."
      />

      <Hero groups={groups} count={techniques?.length} />
      {groups.length > 0 && <PositionMats groups={groups} />}
      {ofDay && <TechniqueOfDay technique={ofDay} />}

      <section
        aria-labelledby="clubs"
        className="mt-1.5 flex flex-col gap-6 bg-brand px-4 py-10 text-on-brand md:px-12 md:py-16"
      >
        <h2 id="clubs" className="m-0 font-display text-[56px] leading-[0.92] md:text-[112px]">
          Tu donnes des cours&nbsp;?
        </h2>
        <p className="m-0 max-w-[32em] text-lg leading-relaxed md:text-xl">
          Projette une technique sur l'écran du dojo, mets-la en pause sur chaque étape, puis envoie
          le lien à tes élèves pour qu'ils la revoient chez eux.
        </p>
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="inline-flex min-h-12 items-center self-start rounded-full bg-on-brand px-6 font-bold text-brand no-underline focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-on-brand"
        >
          Nous écrire
        </a>
      </section>
    </main>
  );
}
