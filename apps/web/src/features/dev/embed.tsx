// Mobile prototype B: the web viewer alone, built as one offline HTML file (vite.embed.config.ts)
// and driven by the app through `window.tatamap` and `ReactNativeWebView.postMessage`.
import './embed-model';

import { Canvas } from '@react-three/fiber';
import { Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { TechniqueScene } from '../viewer/TechniqueScene';
import { PHONE_FRAMING_MARGIN, PUBLIC_SCENE } from '../viewer/theme';
import type { EmbedMessage, EmbedState } from './embed-protocol';
import { FrameStats } from './FrameStats';

declare global {
  interface Window {
    tatamap?: { set: (patch: Partial<EmbedState>) => void };
    ReactNativeWebView?: { postMessage: (data: string) => void };
  }
}

const send = (message: EmbedMessage) =>
  window.ReactNativeWebView?.postMessage(JSON.stringify(message));

window.addEventListener('error', (e) => send({ type: 'error', message: e.message }));
window.addEventListener('unhandledrejection', (e) =>
  send({ type: 'error', message: String(e.reason) }),
);

function Embed() {
  const [state, setState] = useState<EmbedState>({
    steps: [],
    stepIndex: 0,
    playing: true,
    speed: 1,
    cameraKey: 0,
    maxDpr: 2,
  });
  useEffect(() => {
    window.tatamap = { set: (patch) => setState((s) => ({ ...s, ...patch })) };
    send({ type: 'ready' });
  }, []);
  if (state.steps.length === 0) return null;
  return (
    <Canvas
      frameloop={state.playing ? 'always' : 'demand'}
      dpr={Math.min(window.devicePixelRatio, state.maxDpr)}
    >
      <color attach="background" args={[PUBLIC_SCENE.background]} />
      <Suspense fallback={null}>
        <TechniqueScene
          steps={state.steps}
          stepIndex={state.stepIndex}
          playing={state.playing}
          speed={state.speed}
          cameraKey={state.cameraKey}
          onStepChange={(index) => {
            setState((s) => ({ ...s, stepIndex: index }));
            send({ type: 'step', index });
          }}
          view="step"
          followStepCamera
          framingMargin={PHONE_FRAMING_MARGIN}
          tatamiColor={PUBLIC_SCENE.tatami}
        />
        <FrameStats
          onFirstFrame={() => send({ type: 'firstFrame' })}
          onSample={(sample) => send({ type: 'stats', ...sample })}
        />
      </Suspense>
    </Canvas>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<Embed />);
