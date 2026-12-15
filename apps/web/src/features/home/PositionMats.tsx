import { Link } from 'react-router';
import { keepQuotes } from '../../lib/typography';
import type { PositionGroup } from '../library/by-position';

const focusRing =
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current';

/** "Par où commencer": each start position, its techniques and where they lead. */
export function PositionMats({ groups }: { groups: readonly PositionGroup[] }) {
  return (
    <section aria-labelledby="debut" className="flex flex-col">
      <h2
        id="debut"
        className="m-0 px-4 pt-16 pb-8 font-display text-[56px] leading-[0.92] md:px-12 md:pt-24 md:pb-12 md:text-[112px]"
      >
        Par où commencer
      </h2>
      {groups.map((group) => (
        <div
          key={group.slug}
          className="grid gap-x-12 gap-y-6 border-t border-line-strong px-4 py-8 md:px-12 md:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]"
        >
          <h3 className="m-0 font-display text-[64px] leading-[0.92] md:text-[96px]">
            <Link
              to={`/bibliotheque?position=${group.slug}`}
              className={`rounded text-inherit no-underline hover:underline hover:decoration-4 hover:underline-offset-8 ${focusRing}`}
            >
              {group.name}
            </Link>
          </h3>
          <ul className="m-0 flex list-none flex-col p-0">
            {group.techniques.map((t) => (
              <li key={t.slug}>
                <Link
                  to={`/techniques/${t.slug}`}
                  className={`flex min-h-13 items-center justify-between gap-5 rounded-md px-3 py-2 text-lg leading-tight font-bold text-inherit no-underline transition-colors hover:bg-field hover:text-field-ink -mx-3 md:text-xl ${focusRing}`}
                >
                  <span>{keepQuotes(t.name)}</span>
                  <span className="shrink-0 text-base font-medium opacity-75">
                    {t.endPosition?.name ?? 'Soumission'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
