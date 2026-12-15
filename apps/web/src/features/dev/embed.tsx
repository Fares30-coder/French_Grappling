// Mobile prototype B: the web viewer alone, built as one offline HTML file (vite.embed.config.ts)
// and driven by the app through `window.tatamap` and `ReactNativeWebView.postMessage`.
import './embed-model';

import { Canvas } from '@react-three/fiber';
import type { CurrentPose } from '@tatamap/shared';
import { Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DOJO_CANVAS } from '../viewer/Dojo';
import { TechniqueScene } from '../viewer/TechniqueScene';
import { PHONE_FRAMING_MARGIN } from '../viewer/theme';
import { requestSnapshot, useSnapshot } from '../viewer/thumbnail-store';
import { SnapshotRenderer } from '../viewer/thumbnails';
import type { EmbedMessage, EmbedState } from './embed-protocol';
import { FrameStats } from './FrameStats';

declare global {
  interface Window {
    tatamap?: {
      set: (patch: Partial<EmbedState>) => void;
      /** Draws a technique's still image, answered by a 'snapshot' message. */
      snapshot: (key: string, pose: CurrentPose) => void;
    };
    ReactNativeWebView?: { postMessage: (data: string) => void };
  }
}

const send = (message: EmbedMessage) =>
  window.ReactNativeWebView?.postMessage(JSON.stringify(message));

window.addEventListener('error', (e) => send({ type: 'error', message: e.message }));
window.addEventListener('unhandledrejection', (e) =>
  send({ type: 'error', message: String(e.reason) }),
);

/** Cards are as wide as the phone: sharper than on the site. */
const SNAPSHOT_DPR = 1.5;

function Snapshot({ snapshotKey }: { snapshotKey: string }) {
  const url = useSnapshot(snapshotKey);
  useEffect(() => {
    if (url) send({ type: 'snapshot', key: snapshotKey, url });
  }, [url, snapshotKey]);
  return <SnapshotRenderer dpr={SNAPSHOT_DPR} />;
}

function Embed() {
  const [snapshotKey, setSnapshotKey] = useState<string | null>(null);
  const [state, setState] = useState<EmbedState>({
    steps: [],
    stepIndex: 0,
    playing: true,
    speed: 1,
    cameraKey: 0,
    maxDpr: 2,
    framingMargin: PHONE_FRAMING_MARGIN,
    offset: [0, 0],
  });
  useEffect(() => {
    window.tatamap = {
      set: (patch) => setState((s) => ({ ...s, ...patch })),
      snapshot: (key, pose) => {
        requestSnapshot(key, pose);
        setSnapshotKey(key);
      },
    };
    send({ type: 'ready' });
  }, []);
  if (snapshotKey) return <Snapshot snapshotKey={snapshotKey} />;
  if (state.steps.length === 0) return null;
  return (
    // Transparent, like the site's pages: the app paints the mat's color, and may print text on it.
    <Canvas
      {...DOJO_CANVAS}
      frameloop={state.playing ? 'always' : 'demand'}
      dpr={Math.min(window.devicePixelRatio, state.maxDpr)}
    >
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
          framingMargin={state.framingMargin}
          offset={state.offset}
          dojo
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
