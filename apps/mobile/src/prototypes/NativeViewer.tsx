import { Canvas } from '@react-three/fiber/native';
import { Suspense } from 'react';
import { FrameStats } from '../../../web/src/features/dev/FrameStats';
import { TechniqueScene } from '../../../web/src/features/viewer/TechniqueScene';
import { PHONE_FRAMING_MARGIN, PUBLIC_SCENE } from '../../../web/src/features/viewer/theme';
import type { PrototypeProps } from './types';

/** Prototype A: the web viewer's scene on React Three Fiber native (expo-gl). */
export function NativeViewer({
  steps,
  stepIndex,
  playing,
  speed,
  cameraKey,
  onStepChange,
  onFirstFrame,
  onSample,
}: PrototypeProps) {
  return (
    <Canvas style={{ flex: 1 }} frameloop={playing ? 'always' : 'demand'}>
      <color attach="background" args={[PUBLIC_SCENE.background]} />
      <Suspense fallback={null}>
        <TechniqueScene
          steps={steps}
          stepIndex={stepIndex}
          playing={playing}
          speed={speed}
          cameraKey={cameraKey}
          onStepChange={onStepChange}
          view="step"
          followStepCamera
          framingMargin={PHONE_FRAMING_MARGIN}
          tatamiColor={PUBLIC_SCENE.tatami}
        />
        <FrameStats onFirstFrame={onFirstFrame} onSample={onSample} />
      </Suspense>
    </Canvas>
  );
}
