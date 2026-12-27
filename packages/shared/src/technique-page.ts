import { LEVEL_LABELS_FR } from './enums';
import type { TechniqueDetail } from './technique';

/** Same title and description in the app and in the static prerender (technique page). */
export const techniquePageTitle = ({ name }: Pick<TechniqueDetail, 'name'>): string =>
  // A name that already ends with a parenthesis keeps a single one.
  `${name.endsWith(')') ? `${name.slice(0, -1)}, JJB)` : `${name} (JJB)`} · Tatamap`;

export const techniquePageDescription = (
  t: Pick<TechniqueDetail, 'name' | 'level'> & { steps: ReadonlyArray<unknown> },
): string => {
  const steps = `${t.steps.length} étape${t.steps.length > 1 ? 's' : ''}`;
  return `${t.name} en jiu-jitsu brésilien : ${steps} en 3D expliquées en français, points clés et erreurs à éviter. Niveau ${LEVEL_LABELS_FR[t.level].toLowerCase()}.`;
};
