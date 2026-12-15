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
