import { useFrame, useThree } from '@react-three/fiber';
import { contentTechniqueSchema } from '@tatamap/shared';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type Object3D, PerspectiveCamera, type SkinnedMesh } from 'three';
import { TechniqueViewer, type ViewerStep } from '../viewer/TechniqueViewer';
import { PUBLIC_SCENE } from '../viewer/theme';

/**
 * DEV ONLY (the route is not registered in production builds). Renders the real TechniqueViewer
 * in a portrait canvas for the `video:render` script, which injects the technique as
 * `window.__TATAMAP_VIDEO__` and calls `window.__TATAMAP_VIDEO_CAPTURE__.frame()` for every frame:
 * time in the timeline, camera and text overlays. The promise resolves once that frame is drawn.
 */

export type VideoText = {
  /** `**word**` is drawn in the accent color. */
  text: string;
  /** Vertical position of the text's center, as a fraction of the height from the top. */
  top: number;
  /** Font size in CSS pixels (the page is 540 px wide). */
  size: number;
  color?: string;
  /** Draw it on a translucent green box. */
  box?: boolean;
  /** Animation state (default fully shown): opacity 0..1, vertical offset in px, scale. */
  opacity?: number;
  dy?: number;
  scale?: number;
};

export type VideoFrameRequest = {
  timeMs: number;
  camera: { position: [number, number, number]; target: [number, number, number]; fov: number };
  texts: VideoText[];
  /** Hides the 3D scene behind a plain card of this color (end card). */
  card?: string;
};

declare global {
  interface Window {
    __TATAMAP_VIDEO__?: unknown;
    __TATAMAP_VIDEO_CAPTURE__?: {
      frame: (request: VideoFrameRequest) => Promise<void>;
      width: number;
      height: number;
    };
  }
}

const WIDTH_PX = 540;
const HEIGHT_PX = 960;
const BOX_COLOR = 'rgba(16, 112, 84, 0.88)';
const ACCENT_COLOR = '#5ee3b0';

/** `**word**` -> accent-colored span. */
function richText(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: static split of one string
      <span key={i} style={{ color: ACCENT_COLOR }}>
        {part.slice(2, -2)}
      </span>
    ) : (
      part
    ),
  );
}

/** True once both fighters show their realistic body (the sticks are only a loading fallback). */
function bodiesReady(scene: Object3D): boolean {
  let skinned = 0;
  scene.traverse((o) => {
    if ((o as SkinnedMesh).isSkinnedMesh && o.visible) skinned += 1;
  });
  return skinned >= 2;
}

/** Drives the camera and resolves the request once its frame has been drawn. */
function CaptureCamera({
  request,
  onDrawn,
}: {
  request: VideoFrameRequest & { id: number };
  onDrawn: (id: number) => void;
}) {
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const frames = useRef({ id: -1, count: 0, done: false });

  useFrame(() => {
    const { position, target, fov } = request.camera;
    camera.position.set(...position);
    camera.up.set(0, 1, 0);
    camera.lookAt(...target);
    if (camera instanceof PerspectiveCamera && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const f = frames.current;
    if (f.id !== request.id) frames.current = { id: request.id, count: 0, done: false };
    frames.current.count += 1;
    if (frames.current.done || frames.current.count < 2 || !bodiesReady(scene)) return;
    frames.current.done = true;
    const id = request.id;
    // One more tick so the drawn frame is presented before the screenshot.
    requestAnimationFrame(() => requestAnimationFrame(() => onDrawn(id)));
  });

  // The canvas renders on demand: keep asking for frames until this request is drawn.
  useEffect(() => {
    const timer = setInterval(() => {
      if (frames.current.id === request.id && frames.current.done) clearInterval(timer);
      else invalidate();
    }, 16);
    return () => clearInterval(timer);
  }, [request.id, invalidate]);

  return null;
}

export function VideoCapturePage() {
  const technique = useMemo(() => {
    const parsed = contentTechniqueSchema.safeParse(window.__TATAMAP_VIDEO__);
    return parsed.success ? parsed.data : null;
  }, []);
  const steps: ViewerStep[] | null = useMemo(
    () => technique?.steps.map((s) => ({ pose: s.pose, transitionMs: s.transitionMs })) ?? null,
    [technique],
  );
  const [request, setRequest] = useState<(VideoFrameRequest & { id: number }) | null>(null);
  const pending = useRef(new Map<number, () => void>());
  const nextId = useRef(1);

  useEffect(() => {
    window.__TATAMAP_VIDEO_CAPTURE__ = {
      width: WIDTH_PX,
      height: HEIGHT_PX,
      frame: (req) =>
        new Promise<void>((resolve) => {
          const id = nextId.current++;
          pending.current.set(id, resolve);
          setRequest({ ...req, id });
        }),
    };
    return () => {
      window.__TATAMAP_VIDEO_CAPTURE__ = undefined;
    };
  }, []);

  if (!technique || !steps) {
    return <p className="p-4">Pas de technique injectée (window.__TATAMAP_VIDEO__).</p>;
  }

  return (
    <div
      id="video-frame"
      style={{
        position: 'relative',
        width: WIDTH_PX,
        height: HEIGHT_PX,
        overflow: 'hidden',
        background: PUBLIC_SCENE.background,
      }}
    >
      <TechniqueViewer
        className="h-full w-full"
        steps={steps}
        stepIndex={0}
        playing={false}
        interactive={false}
        background={PUBLIC_SCENE.background}
        tatamiColor={PUBLIC_SCENE.tatami}
        {...(request ? { timeMs: request.timeMs } : {})}
      >
        {request && (
          <CaptureCamera
            request={request}
            onDrawn={(id) => {
              pending.current.get(id)?.();
              pending.current.delete(id);
            }}
          />
        )}
      </TechniqueViewer>
      {request?.card && (
        <div style={{ position: 'absolute', inset: 0, background: request.card }} />
      )}
      {request?.texts.map((t) => (
        <div
          key={`${t.top}-${t.text}`}
          style={{
            position: 'absolute',
            left: '50%',
            top: `${t.top * 100}%`,
            transform: `translate(-50%, -50%) translateY(${t.dy ?? 0}px) scale(${t.scale ?? 1})`,
            opacity: t.opacity ?? 1,
            width: '82%',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              whiteSpace: 'pre-line',
              fontFamily: 'system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif',
              fontWeight: 800,
              fontSize: t.size,
              lineHeight: 1.18,
              color: t.color ?? '#ffffff',
              padding: t.box ? '0.28em 0.5em' : 0,
              borderRadius: t.box ? 10 : 0,
              background: t.box ? BOX_COLOR : 'transparent',
              textShadow: t.box ? 'none' : '0 2px 6px rgba(0,0,0,0.85)',
            }}
          >
            {richText(t.text)}
          </span>
        </div>
      ))}
    </div>
  );
}
