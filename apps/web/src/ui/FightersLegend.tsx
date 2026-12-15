/** "Toi et ton adversaire" over a viewer: the two fighters' colors, next to the words. */
export function FightersLegend() {
  return (
    <p className="pointer-events-none absolute top-3 left-4 m-0 flex gap-4 text-sm font-bold">
      <span className="flex items-center gap-2">
        <span aria-hidden="true" className="size-3.5 rounded-full bg-accent ring-2 ring-current" />
        Toi
      </span>
      <span className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="size-3.5 rounded-full bg-opponent ring-2 ring-current"
        />
        Ton adversaire
      </span>
    </p>
  );
}
