import { Canvas, useFrame } from '@react-three/fiber';
import { type CurrentPose, DEFAULT_TRANSITION_MS } from '@tatamap/shared';
import { useCallback, useMemo, useRef, useState } from 'react';
import { headroomShift } from './camera';
import { DOJO_CANVAS } from './Dojo';
import { TechniqueScene, type ViewerStep } from './TechniqueScene';
import { setSnapshot, usePendingSnapshot } from './thumbnail-store';

// Lazy-loaded by the library: three.js stays out of the first paint.
//
// ADR 0003 D4, fallback: a fixed canvas with drei Views lagged behind the cards while scrolling
// on phones. Cards now show still images (rendered here, one at a time, by an off-screen canvas)
// and only the playing card mounts a live canvas inside itself.

/** Size of the still images: the cards' 16:10 frame. */
const SNAPSHOT_WIDTH = 720;
const SNAPSHOT_HEIGHT = 450;
const FRAMING_MARGIN = 0.92;

/** Moves the fighters down when a standing one's head would be cut. */
const offsetOf = (pose: CurrentPose) =>
  [0, headroomShift(pose, SNAPSHOT_WIDTH / SNAPSHOT_HEIGHT, FRAMING_MARGIN)] as const;

/** Renders the queued stills, one per mount, then unmounts (freeing its WebGL context). */
export function SnapshotRenderer({ dpr = 1 }: { dpr?: number }) {
  const pending = usePendingSnapshot();
  if (!pending) return null;
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        left: -10_000,
        top: 0,
        width: SNAPSHOT_WIDTH,
        height: SNAPSHOT_HEIGHT,
        pointerEvents: 'none',
      }}
    >
      <Canvas dpr={dpr} frameloop="always" {...DOJO_CANVAS}>
        {/* Keyed: a fresh scene and capture for each image. */}
        <Still
          key={pending.key}
          pose={pending.pose}
          onCapture={(url) => setSnapshot(pending.key, url)}
        />
      </Canvas>
    </div>
  );
}

/** One still image: captured only once the bodies are loaded, never with their stand-in sticks. */
function Still({ pose, onCapture }: { pose: CurrentPose; onCapture: (url: string) => void }) {
  const [settled, setSettled] = useState(false);
  const onSettled = useCallback(() => setSettled(true), []);
  const steps = useMemo(() => [{ pose, transitionMs: DEFAULT_TRANSITION_MS }], [pose]);
  return (
    <>
      <TechniqueScene
        steps={steps}
        stepIndex={0}
        playing={false}
        interactive={false}
        framingMargin={FRAMING_MARGIN}
        offset={offsetOf(pose)}
        onFightersSettled={onSettled}
        dojo
      />
      {settled && <Capture onCapture={onCapture} />}
    </>
  );
}

/** Takes over rendering and captures the canvas on the 2nd frame (pose and camera are set). */
function Capture({ onCapture }: { onCapture: (url: string) => void }) {
  const frames = useRef(0);
  useFrame(({ gl, scene, camera }) => {
    gl.render(scene, camera);
    frames.current += 1;
    // Read right after rendering: no preserveDrawingBuffer needed.
    if (frames.current === 2) onCapture(gl.domElement.toDataURL('image/webp', 0.85));
  }, 1);
  return null;
}

/** The playing card's own small live canvas, same framing and colors as its still image. */
export function LiveThumbnail({ steps }: { steps: ReadonlyArray<ViewerStep> }) {
  return (
    <Canvas aria-hidden="true" dpr={[1, 2]} frameloop="always" {...DOJO_CANVAS}>
      <TechniqueScene
        steps={steps}
        stepIndex={0}
        playing
        interactive={false}
        framingMargin={FRAMING_MARGIN}
        offset={steps[0] && offsetOf(steps[0].pose)}
        dojo
      />
    </Canvas>
  );
}
