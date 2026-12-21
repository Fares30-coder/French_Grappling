import { useQuery } from '@tanstack/react-query';
import {
  type GraphEdge,
  POSITION_ROLE_LABELS_FR,
  positionDetailSchema,
  positionPageDescription,
  positionPageTitle,
} from '@tatamap/shared';
import { Link, useParams } from 'react-router';
import { ApiRequestError, fetchJson } from '../../lib/api';
import { publicUrl } from '../../lib/public-data';
import { buttonClass } from '../../ui/button';
import { legalH2Class, legalPageClass, legalSectionClass } from '../../ui/LegalSections';
import { PageHeader } from '../../ui/text';
import { useGraph } from '../map/use-graph';

function Techniques({ title, edges }: { title: string; edges: GraphEdge[] }) {
  if (edges.length === 0) return null;
  return (
    <section className={legalSectionClass}>
      <h2 className={legalH2Class}>{title}</h2>
      <ul className="m-0 flex list-none flex-col border-b border-line p-0">
        {edges.map(({ technique }) => (
          <li key={technique.slug} className="border-t border-line">
            <Link
              to={`/techniques/${technique.slug}`}
              className="flex min-h-11 items-center py-2 font-bold text-ink no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {technique.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PositionPage() {
  const { slug = '' } = useParams();
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['position', slug],
    queryFn: ({ signal }) =>
      fetchJson(publicUrl({ kind: 'position', slug }), positionDetailSchema, { signal }),
    retry: (failureCount, e) =>
      !(e instanceof ApiRequestError && e.status === 404) && failureCount < 2,
  });
  const edges = useGraph().data?.edges ?? [];

  if (isPending) {
    return (
      <main className={legalPageClass}>
        <div className="h-24 w-2/3 animate-pulse rounded-lg bg-surface" />
      </main>
    );
  }
  if (error) {
    const notFound = error instanceof ApiRequestError && error.status === 404;
    const title = notFound ? 'Position introuvable' : 'Une erreur est survenue';
    return (
      <main className={legalPageClass}>
        <title>{`${title} · Tatamap`}</title>
        <PageHeader title={title} />
        <div className="flex flex-wrap gap-3">
          {!notFound && (
            <button type="button" className={buttonClass('primary')} onClick={() => refetch()}>
              Réessayer
            </button>
          )}
          <Link to="/carte" className={buttonClass('secondary')}>
            Retour à la carte
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={legalPageClass}>
      <title>{positionPageTitle(data)}</title>
      <meta name="description" content={positionPageDescription(data)} />
      <PageHeader
        title={data.name}
        lead={`${POSITION_ROLE_LABELS_FR[data.role]}. ${data.description}`}
      />
      {data.guide?.sections.map((section) => (
        <section key={section.title} className={legalSectionClass}>
          <h2 className={legalH2Class}>{section.title}</h2>
          {section.paragraphs.map((p) => (
            <p key={p} className="m-0">
              {p}
            </p>
          ))}
          {section.items.length > 0 && (
            <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <Techniques
        title="Techniques depuis cette position"
        edges={edges.filter((e) => e.from === slug)}
      />
      <Techniques title="Techniques pour y arriver" edges={edges.filter((e) => e.to === slug)} />
      <div>
        <Link to={`/carte?position=${slug}`} className={buttonClass('secondary')}>
          Voir sur la carte
        </Link>
      </div>
    </main>
  );
}
