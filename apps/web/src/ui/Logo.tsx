/** The logo: a knotted belt (decorative: the name is always written next to it). */
export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className="shrink-0 fill-brand"
    >
      <path d="M0 6h8.5l3.9 8H0zM19.3 6H32v8h-8.9z" />
      <path d="M10.4 4h7.1l12.3 25-6.6 2.2z" />
      <path d="M11.2 16h3.1l2.6 5.2L11 31l-6.4-2.8z" />
    </svg>
  );
}
