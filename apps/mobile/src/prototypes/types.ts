import type { TechniqueDetail } from '@tatamap/shared';
import type { FrameStatsSample } from '../../../web/src/features/dev/FrameStats';

/** Both prototypes take the same props, so the app around them is identical. */
export type PrototypeProps = {
  steps: TechniqueDetail['steps'];
  stepIndex: number;
  playing: boolean;
  speed: number;
  /** Bump to re-frame the current step. */
  cameraKey: number;
  onStepChange: (index: number) => void;
  onFirstFrame: () => void;
  onSample: (sample: FrameStatsSample) => void;
  onError: (message: string) => void;
};
