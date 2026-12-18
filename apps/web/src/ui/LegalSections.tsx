import type { LegalInline, LegalSection, LegalText } from '@tatamap/shared';
import { Link } from 'react-router';
import { LegalValue } from './Todo';

export const legalPageClass =
  'mx-auto flex max-w-[800px] flex-col gap-8 px-4 py-10 md:px-16 md:py-14';
export const legalSectionClass = 'flex flex-col gap-2 text-[16px] leading-relaxed text-ink-muted';
export const legalH2Class = 'm-0 font-display text-[28px] font-bold text-ink';

function Inline({ part }: { part: LegalInline }) {
  if (typeof part === 'string') return part;
  if (part.kind === 'strong') return <strong className="text-ink">{part.text}</strong>;
  if (part.kind === 'value') return <LegalValue value={part.value} label={part.label} />;
  if (part.href.startsWith('/'))
    return (
      <Link to={part.href} className="text-accent-bright">
        {part.text}
      </Link>
    );
  return (
    <a href={part.href} rel="noreferrer noopener">
      {part.text}
    </a>
  );
}

// The text is fixed at build time: its order never changes, so an index is a stable key.
const inlines = (text: LegalText) =>
  // biome-ignore lint/suspicious/noArrayIndexKey: static text
  text.map((part, i) => <Inline key={i} part={part} />);

/** The sections of a legal page, from the text shared with the prerender. */
export function LegalSections({ sections }: { sections: ReadonlyArray<LegalSection> }) {
  return sections.map((section) => (
    <section key={section.title} className={legalSectionClass}>
      <h2 id={section.id} className={legalH2Class}>
        {section.title}
      </h2>
      {section.blocks.map((block, i) =>
        block.kind === 'list' ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: static text
          <ul key={i} className="m-0 flex list-disc flex-col gap-1.5 pl-5">
            {block.items.map((item, j) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: static text
              <li key={j}>{inlines(item)}</li>
            ))}
          </ul>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: static text
          <p key={i} className="m-0">
            {inlines(block.text)}
          </p>
        ),
      )}
    </section>
  ));
}
