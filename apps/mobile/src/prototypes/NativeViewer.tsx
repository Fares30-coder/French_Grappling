import { Canvas } from '@react-three/fiber/native';
import { Suspense } from 'react';
import { FrameStats } from '../../../web/src/features/dev/FrameStats';
import { TechniqueScene } from '../../../web/src/features/viewer/TechniqueScene';
import type { PrototypeProps } from './types';

/** Prototype A: the web viewer's scene on React Three Fiber native (expo-gl). */
export function NativeViewer({
  steps,
  stepIndex,
  playing,
  onStepChange,
  onFirstFrame,
  onSample,
}: PrototypeProps) {
  return (
    <Canvas style={{ flex: 1 }} frameloop={playing ? 'always' : 'demand'}>
      <color attach="background" args={['#0b0f14']} />
      <Suspense fallback={null}>
        <TechniqueScene
          steps={steps}
          stepIndex={stepIndex}
          playing={playing}
          onStepChange={onStepChange}
          view="step"
          followStepCamera
          tatamiColor="#1f2937"
        />
        <FrameStats onFirstFrame={onFirstFrame} onSample={onSample} />
      </Suspense>
    </Canvas>
  );
}
