const DAY_MS = 86_400_000;

/**
 * The technique of the day: the same for everyone on a given date, with no server. Each technique
 * comes up once before any comes back. `excluded` is the one already playing at the top.
 */
export function techniqueOfDay<T extends { slug: string }>(
  techniques: readonly T[],
  date: Date,
  excluded?: string,
): T | undefined {
  const pool = techniques
    .filter((t) => t.slug !== excluded)
    .sort((a, b) => (a.slug < b.slug ? -1 : 1));
  if (pool.length === 0) return undefined;
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
  return pool[(day * strideFor(pool.length)) % pool.length];
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** A step that visits the whole list without following it (the slugs' order groups variants). */
function strideFor(length: number): number {
  let stride = Math.max(1, Math.round(length * 0.38));
  while (gcd(stride, length) !== 1) stride += 1;
  return stride;
}
