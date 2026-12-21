/** The only module that knows where public (read-only) data lives (ADR 0006 D3). */
export type PublicResource =
  | { kind: 'techniques' }
  | { kind: 'technique'; slug: string }
  | { kind: 'positions' }
  | { kind: 'position'; slug: string }
  | { kind: 'graph' }
  | { kind: 'tags' };

/** Build-time constant: 'static' for the deployed site, 'api' (default) for local dev. */
const isStatic = (): boolean => import.meta.env.VITE_DATA_SOURCE === 'static';

export function publicUrl(resource: PublicResource): string {
  const path =
    resource.kind === 'technique' || resource.kind === 'position'
      ? `${resource.kind}s/${encodeURIComponent(resource.slug)}`
      : resource.kind;
  return isStatic() ? `/data/v1/${path}.json` : `/api/${path}`;
}
