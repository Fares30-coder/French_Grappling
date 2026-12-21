import { useQuery } from '@tanstack/react-query';
import { graphSchema } from '@tatamap/shared';
import { fetchJson } from '../../lib/api';
import { publicUrl } from '../../lib/public-data';

export function useGraph() {
  return useQuery({
    queryKey: ['graph'],
    queryFn: ({ signal }) => fetchJson(publicUrl({ kind: 'graph' }), graphSchema, { signal }),
  });
}
