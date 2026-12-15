/** The plain color behind the rendered videos (the site's scenes are transparent). */
export const VIDEO_BACKGROUND = '#4a5357';

/** The mobile app's scene: a plain dark mat, without the site's dojo. */
export const PHONE_SCENE = { background: '#121517', tatami: '#22302b' } as const;

/** Phone viewers are narrow: frame the fighters closer than on the site. */
export const PHONE_FRAMING_MARGIN = 0.72;
