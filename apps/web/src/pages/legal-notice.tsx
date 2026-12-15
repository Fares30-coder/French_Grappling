import { LEGAL_NOTICE_DESCRIPTION, LEGAL_NOTICE_TITLE, legalNoticeSections } from '@tatamap/shared';
import { LEGAL } from '../legal';
import { LegalSections, legalPageClass } from '../ui/LegalSections';
import { PageHeader } from '../ui/text';

export function LegalNoticePage() {
  return (
    <main className={legalPageClass}>
      <title>{`${LEGAL_NOTICE_TITLE} · Tatamap`}</title>
      <meta name="description" content={LEGAL_NOTICE_DESCRIPTION} />
      <PageHeader title={LEGAL_NOTICE_TITLE} />
      <LegalSections sections={legalNoticeSections(LEGAL)} />
    </main>
  );
}
