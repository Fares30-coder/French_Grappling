/** The plain color behind the rendered videos (the site's scenes are transparent). */
export const VIDEO_BACKGROUND = '#4a5357';

/**
 * The blue mat without the dojo, for the app's native engine: the dojo draws its textures on a DOM
 * canvas. The background is the site's `--color-field`.
 */
export const PHONE_SCENE = { background: '#334b78', tatami: '#2d4370' } as const;

/** Phone viewers are narrow: frame the fighters closer than on the site. */
export const PHONE_FRAMING_MARGIN = 0.72;
