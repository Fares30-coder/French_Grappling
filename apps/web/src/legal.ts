import { type LegalField, type LegalIdentity, legalValue } from '@tatamap/shared';

/**
 * Publisher identity for the legal notice (LCEN art. 6) and the privacy policy.
 * Values come from build-time variables (VITE_LEGAL_*, GitHub Actions variables) so that no personal
 * data lives in this public repo. Unset = `null`: the pages then show a visible "À COMPLÉTER" mark,
 * and `missingLegalFields()` tells the CI/Fares what is left to fill before launch.
 * The prerender reads the same variables (apps/api/scripts/site-export.ts).
 */
export const LEGAL: LegalIdentity = {
  name: legalValue(import.meta.env.VITE_LEGAL_NAME),
  status: legalValue(import.meta.env.VITE_LEGAL_STATUS),
  siret: legalValue(import.meta.env.VITE_LEGAL_SIRET),
  address: legalValue(import.meta.env.VITE_LEGAL_ADDRESS),
  email: legalValue(import.meta.env.VITE_LEGAL_EMAIL),
  director: legalValue(import.meta.env.VITE_LEGAL_DIRECTOR),
};

export function missingLegalFields(legal: LegalIdentity = LEGAL): LegalField[] {
  return (Object.keys(legal) as LegalField[]).filter((k) => legal[k] === null);
}
