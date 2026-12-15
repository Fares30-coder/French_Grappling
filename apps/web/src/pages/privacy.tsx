import { PRIVACY_DESCRIPTION, PRIVACY_LEAD, PRIVACY_TITLE, privacySections } from '@tatamap/shared';
import { ADSENSE_CLIENT } from '../features/ads/adsense';
import { LEGAL } from '../legal';
import { LegalSections, legalPageClass } from '../ui/LegalSections';
import { PageHeader } from '../ui/text';

export function PrivacyPage() {
  return (
    <main className={legalPageClass}>
      <title>{`${PRIVACY_TITLE} · Tatamap`}</title>
      <meta name="description" content={PRIVACY_DESCRIPTION} />
      <PageHeader title={PRIVACY_TITLE} lead={PRIVACY_LEAD} />
      <LegalSections sections={privacySections(LEGAL, Boolean(ADSENSE_CLIENT))} />
    </main>
  );
}
