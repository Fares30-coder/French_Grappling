import { ABOUT_DESCRIPTION, ABOUT_LEAD, ABOUT_SECTIONS, ABOUT_TITLE } from '@tatamap/shared';
import { Link } from 'react-router';
import { CONTACT_EMAIL } from '../config';
import { buttonClass } from '../ui/button';
import { PageHeader } from '../ui/text';
import { legalH2Class, legalPageClass, legalSectionClass } from './legal-notice';

export function AboutPage() {
  return (
    <main className={legalPageClass}>
      <title>{`${ABOUT_TITLE} · Tatamap`}</title>
      <meta name="description" content={ABOUT_DESCRIPTION} />
      <PageHeader eyebrow="Le projet" title={ABOUT_TITLE} lead={ABOUT_LEAD} />
      {ABOUT_SECTIONS.map((section) => (
        <section key={section.title} className={legalSectionClass}>
          <h2 className={legalH2Class}>{section.title}</h2>
          {section.paragraphs.map((p) => (
            <p key={p} className="m-0">
              {p}
            </p>
          ))}
        </section>
      ))}
      <div className="flex flex-wrap gap-3">
        <a href={`mailto:${CONTACT_EMAIL}`} className={buttonClass('primary')}>
          Nous contacter
        </a>
        <Link to="/bibliotheque" className={buttonClass('secondary')}>
          Explorer la bibliothèque
        </Link>
      </div>
    </main>
  );
}
