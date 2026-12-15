import type { CurrentPose } from '@tatamap/shared';

/** Bump when the look changes (body model, mat, lights, framing): every preview is drawn again. */
const LOOK_VERSION = 1;

/** FNV-1a, 32 bits: only tells one pose from another. */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16);
}

/** Name of a technique's saved preview: another one as soon as its pose changes. */
export const previewFileName = (slug: string, pose: CurrentPose): string =>
  `${slug}--${LOOK_VERSION}-${hash(JSON.stringify(pose))}`;

/** The base64 content of an image data URL; null for anything else. */
export const imageBase64 = (dataUrl: string): string | null =>
  /^data:image\/(?:png|webp);base64,([A-Za-z0-9+/]+=*)$/.exec(dataUrl)?.[1] ?? null;
