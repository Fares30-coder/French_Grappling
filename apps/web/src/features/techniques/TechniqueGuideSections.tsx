import { type GuideParagraph, TECHNIQUE_GUIDE_TITLES, type TechniqueGuide } from '@tatamap/shared';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

const linkClass =
  'rounded font-bold text-ink underline decoration-line-stronger underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

// The text comes whole from the content and never changes on screen: an index is a stable key.
function Paragraph({ pieces }: { pieces: GuideParagraph }) {
  return pieces.map((p, i) => {
    if (typeof p === 'string') return p;
    if ('technique' in p)
      return (
        // biome-ignore lint/suspicious/noArrayIndexKey: static text
        <Link key={i} to={`/techniques/${p.technique}`} className={linkClass}>
          {p.text}
        </Link>
      );
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: static text
      <a key={i} href={p.href} rel="noreferrer noopener" className={linkClass}>
        {p.text}
      </a>
    );
  });
}

const paragraphs = (list: GuideParagraph[]) =>
  list.map((pieces, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: static text
    <p key={i} className="m-0">
      <Paragraph pieces={pieces} />
    </p>
  ));

function GuideSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={id}
      className="flex max-w-[760px] flex-col gap-3 text-base leading-relaxed text-ink-soft"
    >
      <h2 id={id} className="m-0 font-display text-[28px] font-bold text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Shown after the viewer and the steps. */
export function GuideIntro({ guide }: { guide: TechniqueGuide }) {
  return (
    <GuideSection id="introduction" title={TECHNIQUE_GUIDE_TITLES.intro}>
      {paragraphs(guide.intro)}
    </GuideSection>
  );
}

/** Shown after the key points and common mistakes. */
export function GuideReactionsAndSafety({ guide }: { guide: TechniqueGuide }) {
  return (
    <>
      <GuideSection id="reactions" title={TECHNIQUE_GUIDE_TITLES.reactions}>
        {guide.reactionsIntro && paragraphs([guide.reactionsIntro])}
        <ul className="m-0 flex list-disc flex-col gap-2.5 py-0 pr-0 pl-[18px]">
          {guide.reactions.map((r) => (
            <li key={r.lead}>
              <strong className="text-ink">{r.lead}</strong> <Paragraph pieces={r.text} />
            </li>
          ))}
        </ul>
      </GuideSection>
      <GuideSection id="securite" title={TECHNIQUE_GUIDE_TITLES.safety}>
        {paragraphs(guide.safety)}
      </GuideSection>
    </>
  );
}
