import { TERMS_DESCRIPTION, TERMS_LEAD, TERMS_TITLE, termsSections } from '@tatamap/shared';
import { LEGAL } from '../legal';
import { LegalSections, legalPageClass } from '../ui/LegalSections';
import { PageHeader } from '../ui/text';

export function TermsPage() {
  return (
    <main className={legalPageClass}>
      <title>{`${TERMS_TITLE} · Tatamap`}</title>
      <meta name="description" content={TERMS_DESCRIPTION} />
      <PageHeader title={TERMS_TITLE} lead={TERMS_LEAD} />
      <LegalSections sections={termsSections(LEGAL)} />
    </main>
  );
}
