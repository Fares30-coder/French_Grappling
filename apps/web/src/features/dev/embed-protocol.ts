import type { ViewerStep } from '../viewer/TechniqueScene';
import type { FrameStatsSample } from './FrameStats';

/** App -> page, through `window.tatamap.set`. */
export type EmbedState = {
  steps: ViewerStep[];
  stepIndex: number;
  playing: boolean;
  speed: number;
  /** Bump to re-frame the current step ("Recentrer"). */
  cameraKey: number;
  /** Pixel ratio cap (the site uses 2). Full device ratio = as many pixels as the native canvas. */
  maxDpr: number;
  /** Same as the scene's props: how close, and where the fighters sit. */
  framingMargin: number;
  offset: readonly [number, number];
};
/** Page -> app, JSON through `ReactNativeWebView.postMessage`. */
export type EmbedMessage =
  | { type: 'ready' }
  | { type: 'firstFrame' }
  | { type: 'step'; index: number }
  | ({ type: 'stats' } & FrameStatsSample)
  /** The still image asked through `window.tatamap.snapshot`, as a data URL. */
  | { type: 'snapshot'; key: string; url: string }
  | { type: 'error'; message: string };
