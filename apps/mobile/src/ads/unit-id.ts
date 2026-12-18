/**
 * The banner to ask AdMob for. Development always gets Google's test ads: showing (and tapping)
 * real ones there can close the AdMob account. A release without its own ID shows no ad.
 */
export function bannerUnitId(
  dev: boolean,
  testId: string,
  releaseId: string | undefined,
): string | null {
  return dev ? testId : releaseId?.trim() || null;
}

/** "Ad choices" only makes sense where an ad can show: a build with a banner, for a non-buyer. */
export function hasAdChoices(unitId: string | null, status: 'unknown' | 'free' | 'owned'): boolean {
  return unitId !== null && status === 'free';
}
