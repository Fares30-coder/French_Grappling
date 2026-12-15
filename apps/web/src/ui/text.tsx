/** Page header: the condensed h1 and an optional lead. */
export function PageHeader({ title, lead }: { title: string; lead?: string }) {
  return (
    <header className="flex flex-col gap-3">
      <h1 className="m-0 font-display text-[56px] leading-[0.92] md:text-[112px]">{title}</h1>
      {lead && (
        <p className="m-0 max-w-[40em] text-[17px] leading-relaxed text-ink-muted">{lead}</p>
      )}
    </header>
  );
}
