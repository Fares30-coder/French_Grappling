/** Colors of the 3D scene on the public pages (dark theme). The editor keeps its light defaults. */
export const PUBLIC_SCENE = {
  background: '#121517',
  tatami: '#22302b',
  /** Behind the library thumbnails (stills and live), so the swap between them is seamless. */
  thumbnail: '#16201e',
} as const;

/** Phone viewers are narrow: frame the fighters closer than on the site. */
export const PHONE_FRAMING_MARGIN = 0.72;
