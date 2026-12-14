/** "Toi et ton adversaire" over a viewer: the two fighters' colors, in words. */
export function FightersLegend() {
  return (
    <p className="pointer-events-none absolute top-3 left-4 m-0 text-sm text-ink-soft">
      <span className="font-bold text-accent-bright">Toi</span> et{' '}
      <span className="font-bold text-opponent-bright">ton adversaire</span>
    </p>
  );
}
