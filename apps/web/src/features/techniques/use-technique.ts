import { useQuery } from '@tanstack/react-query';
import { techniqueDetailSchema, techniqueGuideResponseSchema } from '@tatamap/shared';
import { ApiRequestError, fetchJson } from '../../lib/api';
import { publicUrl } from '../../lib/public-data';

/** `enabled: false` waits (the library fetches a technique only when its card starts playing). */
export function useTechnique(slug: string, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ['technique', slug],
    enabled,
    queryFn: ({ signal }) =>
      fetchJson(publicUrl({ kind: 'technique', slug }), techniqueDetailSchema, { signal }),
    // A 404 will not fix itself: do not retry it.
    retry: (failureCount, error) =>
      !(error instanceof ApiRequestError && error.status === 404) && failureCount < 2,
  });
}

/** The long text of a technique page. A failure only hides it: the page stands without. */
export function useTechniqueGuide(slug: string) {
  return useQuery({
    queryKey: ['technique-guide', slug],
    queryFn: ({ signal }) =>
      fetchJson(publicUrl({ kind: 'guide', slug }), techniqueGuideResponseSchema, { signal }),
    retry: (failureCount, error) =>
      !(error instanceof ApiRequestError && error.status === 404) && failureCount < 2,
  });
}
