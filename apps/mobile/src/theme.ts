/** Colors of the public site (apps/web/src/index.css). */
export const colors = {
  ground: '#1c1f21',
  surface: '#25292c',
  surfaceSunken: '#121517',
  line: '#373d40',
  lineStrong: '#454c50',
  lineStronger: '#576065',
  ink: '#ecefee',
  inkSoft: '#cfd4d2',
  inkMuted: '#a3aca9',
  inkFaint: '#8e9895',
  /** The one color of the app: the blue of the mat, and what is written on it. */
  field: '#334b78',
  fieldInk: '#ebe7db',
  /** Actions and what is selected. */
  brand: '#ebe7db',
  onBrand: '#1c1f21',
  /** The two fighters; also better positions (green), submissions and mistakes (orange). */
  accent: '#1d9e75',
  accentBright: '#3cc596',
  accentSoft: '#7bddb9',
  opponent: '#d85a30',
  opponentBright: '#ee8460',
  opponentSoft: '#f3a383',
} as const;

/** Archivo condensed, the site's title font (loaded in App.tsx). The file is already extra bold. */
export const DISPLAY_FONT = 'ArchivoCondensed-Display';

/**
 * A title in the display font. The line is as high as the letters: iOS cuts accents off anything
 * tighter. Never add a fontWeight: Android would thicken it again.
 */
export const display = (fontSize: number) => ({
  fontFamily: DISPLAY_FONT,
  fontSize,
  lineHeight: Math.round(fontSize * 1.04),
});
