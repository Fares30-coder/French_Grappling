import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import {
  type CameraHint,
  type CurrentJoint,
  type CurrentPose,
  DEFAULT_HOLD_MS,
  type FighterId,
  interpolatePose,
  interpolateThumbs,
  smoothstep,
  type ThumbHints,
  thumbHints,
} from '@tatamap/shared';
import {
  type ElementRef,
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  OrthographicCamera as OrthographicCameraImpl,
  PerspectiveCamera as PerspectiveCameraImpl,
  Vector3,
} from 'three';
import { type CameraFrame, fitStepCamera, frameCamera, STEP_FOV, type ViewPreset } from './camera';
import { Dojo } from './Dojo';
import { FighterMesh, type FighterMeshHandle } from './FighterMesh';
import { shouldReapplyPose } from './reapply';
import { Tatami } from './Tatami';
import { buildTimeline, isStepEcho, sampleTimeline, timeAtStep } from './timeline';

export type { ViewPreset } from './camera';

export type ViewerStep = { pose: CurrentPose; transitionMs: number };
export type JointRef = { fighter: FighterId; joint: CurrentJoint };

export type TechniqueSceneProps = {
  steps: ReadonlyArray<ViewerStep>;
  /** Controlled: step to show / play from. */
  stepIndex: number;
  playing: boolean;
  /** Playback speed multiplier (default 1). */
  speed?: number;
  /** Restart on the first step after the last one (default true). */
  loop?: boolean;
  /** How long each step is held, in ms (default DEFAULT_HOLD_MS). */
  holdMs?: number;
  /** OrbitControls on/off (default true; false for thumbnails). */
  interactive?: boolean;
  /**
   * Controlled playback position in ms (video capture): shows the pose of the timeline at that
   * time, exactly as playback would. Leave undefined everywhere else.
   */
  timeMs?: number;
  /** Emitted when playback enters a new step. */
  onStepChange?: (index: number) => void;

  /** Framing, applied on mount and when `view` or `cameraKey` changes (never forced during playback otherwise). */
  view?: ViewPreset;
  /** Bump to re-apply the current step's camera (e.g. "Recentrer"). */
  cameraKey?: number;
  /**
   * 'step' view: glide to each step's suggested camera as the steps change, until the user
   * rotates or zooms the view; `cameraKey` (Recentrer) resumes following. Default false (editor).
   */
  followStepCamera?: boolean;
  /** 'step' view: distance multiplier around the fighters (> 1 for thumbnails). Default 1. */
  framingMargin?: number;

  /** Editor: joint picking and highlight. Spheres are pickable only when this is set. */
  onJointPointerDown?: (joint: JointRef) => void;
  selectedJoint?: JointRef | null;
  /** Editor: translucent "onion skin" pose (e.g. previous step). Not pickable. */
  ghostPose?: CurrentPose | null;

  /** Mat color without the dojo (default: the editor's light grey). */
  tatamiColor?: string;
  /** Public pages: transparent mat, shadows and rim lights (its canvas takes DOJO_CANVAS). */
  dojo?: boolean;
  /** Mouse wheel and pinch zoom (default true). Off where the page must scroll over the scene. */
  zoomable?: boolean;
  /**
   * Where the fighters sit, as a fraction of the viewport off its centre ([0.2, 0] = to the
   * right, [0, 0.2] = lower), to leave room for text. The rotation stays centred on them.
   */
  offset?: readonly [number, number];

  /** Called once both fighters have their final look (body loaded, or sticks for good). */
  onFightersSettled?: () => void;

  /** Extra 3D content rendered inside the scene (TransformControls, camera capture...). */
  children?: ReactNode;
};

// A long frame (background tab, breakpoint) must not make the animation jump.
const MAX_DELTA_S = 0.1;
/** How fast the camera glides to a new step's framing (1/s; ~1 s to get there). */
const CAMERA_FOLLOW_RATE = 3;

/**
 * Everything inside the canvas. Owns its camera (drei cameras with makeDefault) and its controls,
 * so it works the same in a <Canvas> or in a drei <View>.
 */
export function TechniqueScene({
  steps,
  stepIndex,
  playing,
  speed = 1,
  loop = true,
  holdMs = DEFAULT_HOLD_MS,
  interactive = true,
  timeMs,
  onStepChange,
  view = 'step',
  cameraKey = 0,
  followStepCamera = false,
  framingMargin = 1,
  onJointPointerDown,
  selectedJoint = null,
  ghostPose = null,
  tatamiColor,
  dojo = false,
  zoomable = true,
  offset,
  onFightersSettled,
  children,
}: TechniqueSceneProps) {
  const meRef = useRef<FighterMeshHandle>(null);
  const opponentRef = useRef<FighterMeshHandle>(null);
  const ghostMeRef = useRef<FighterMeshHandle>(null);
  const ghostOpponentRef = useRef<FighterMeshHandle>(null);
  const timeline = useMemo(() => buildTimeline(steps, { holdMs }), [steps, holdMs]);
  const invalidate = useThree((s) => s.invalidate);

  const elapsedRef = useRef(0);
  // Step currently shown / highlighted, as far as this component knows.
  const shownStepRef = useRef<number | null>(null);
  // Last index emitted through onStepChange (only tracked when a listener exists).
  const lastEmittedRef = useRef<number | null>(null);
  const onStepChangeRef = useRef(onStepChange);
  onStepChangeRef.current = onStepChange;
  // Previous values, to tell what changed between two runs of the pose effect.
  const prevStepIndexRef = useRef<number | null>(null);
  const prevStepsRef = useRef<ReadonlyArray<ViewerStep> | null>(null);

  /**
   * `hands`: the shown step's (a transition takes the next step's, like the videos); `thumbs`:
   * the pose's own, or the hints of a transition (interpolateThumbs).
   */
  const applyPose = useCallback(
    (
      pose: CurrentPose,
      hands: CurrentPose['hands'] = pose.hands,
      thumbs: ThumbHints = thumbHints(pose.thumbs),
    ) => {
      const { me, opponent } = pose.fighters;
      meRef.current?.setPose(me, { other: opponent, hands: hands?.me, thumbs: thumbs.me });
      opponentRef.current?.setPose(opponent, {
        other: me,
        hands: hands?.opponent,
        thumbs: thumbs.opponent,
      });
      invalidate(); // the canvas only renders on demand when stopped
    },
    [invalidate],
  );

  // `stepIndex` changed from outside, or `steps` edited while stopped: show that step's pose.
  // Echoes of our own onStepChange are ignored, so there is no feedback loop.
  useLayoutEffect(() => {
    const stepIndexChanged = prevStepIndexRef.current !== stepIndex;
    const stepsChanged = prevStepsRef.current !== steps;
    prevStepIndexRef.current = stepIndex;
    prevStepsRef.current = steps;
    const isEcho = isStepEcho(shownStepRef.current, lastEmittedRef.current, stepIndex);
    if (!shouldReapplyPose({ playing, stepIndexChanged, stepsChanged, isEcho })) return;
    lastEmittedRef.current = null;
    shownStepRef.current = stepIndex;
    elapsedRef.current = timeAtStep(timeline, stepIndex);
    const pose = steps[stepIndex]?.pose;
    if (pose) applyPose(pose);
  }, [stepIndex, timeline, steps, playing, applyPose]);

  useLayoutEffect(() => {
    if (!ghostPose) return;
    ghostMeRef.current?.setPose(ghostPose.fighters.me);
    ghostOpponentRef.current?.setPose(ghostPose.fighters.opponent);
    invalidate();
  }, [ghostPose, invalidate]);

  const settledRef = useRef(new Set<FighterId>());
  const settle = useMemo(() => {
    if (!onFightersSettled) return null;
    const settled = (fighter: FighterId) => () => {
      settledRef.current.add(fighter);
      if (settledRef.current.size === 2) onFightersSettled();
    };
    return { me: settled('me'), opponent: settled('opponent') };
  }, [onFightersSettled]);

  // Editor picking: tag the joint with its fighter.
  const pickMe = useMemo(
    () =>
      onJointPointerDown && ((joint: CurrentJoint) => onJointPointerDown({ fighter: 'me', joint })),
    [onJointPointerDown],
  );
  const pickOpponent = useMemo(
    () =>
      onJointPointerDown &&
      ((joint: CurrentJoint) => onJointPointerDown({ fighter: 'opponent', joint })),
    [onJointPointerDown],
  );

  /** Applies the timeline's pose at `elapsedMs`; returns the step it belongs to. */
  const applyTime = useCallback(
    (elapsedMs: number): { from: number; to: number; t: number } | null => {
      const { stepIndex: from, nextIndex: to, t } = sampleTimeline(timeline, elapsedMs, { loop });
      const a = steps[from]?.pose;
      const b = steps[to]?.pose;
      if (!a || !b) return null;
      applyPose(
        t === 0 ? a : interpolatePose(a, b, t),
        (t === 0 ? a : b).hands,
        interpolateThumbs(a.thumbs, b.thumbs, smoothstep(t)),
      );
      return { from, to, t };
    },
    [timeline, steps, loop, applyPose],
  );

  // Controlled time (video capture): declared after the step effect, so it wins on mount.
  useLayoutEffect(() => {
    if (timeMs === undefined) return;
    elapsedRef.current = timeMs;
    applyTime(timeMs);
  }, [timeMs, applyTime]);

  useFrame((_, delta) => {
    if (!playing || steps.length === 0) return;
    elapsedRef.current += Math.min(delta, MAX_DELTA_S) * 1000 * speed;

    const sample = applyTime(elapsedRef.current);
    if (!sample) return;
    const { from, to, t } = sample;

    // Entering a transition means entering the next step.
    const entered = t > 0 ? to : from;
    if (entered !== shownStepRef.current) {
      shownStepRef.current = entered;
      if (onStepChangeRef.current) {
        lastEmittedRef.current = entered;
        onStepChangeRef.current(entered);
      }
    }
  });

  // Camera framing: on mount and whenever the view preset or `cameraKey` changes.
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const widthRef = useRef(size.width);
  widthRef.current = size.width;
  const aspectRef = useRef(size.width / Math.max(size.height, 1));
  aspectRef.current = size.width / Math.max(size.height, 1);
  // Set when the user rotates or zooms: the camera then stops following the steps.
  const userMovedRef = useRef(false);
  const lookTargetRef = useRef(new Vector3());
  const stepHintRef = useRef(steps[stepIndex]?.pose.camera);
  stepHintRef.current = steps[stepIndex]?.pose.camera;
  /**
   * The view's framing. Public views (following, or with a margin) fit the 'step' camera to the
   * viewport; the editor keeps it exact, since it saves the camera it shows as the step's hint.
   */
  const fitsCamera = followStepCamera || framingMargin !== 1;
  const fittedFrame = (hint: CameraHint | undefined): CameraFrame => {
    const frame = frameCamera(view, hint, widthRef.current);
    if (frame.projection !== 'perspective' || !fitsCamera) return frame;
    return {
      ...frame,
      position: fitStepCamera(frame.position, frame.target, aspectRef.current, framingMargin),
    };
  };
  const [controls, setControls] = useState<ElementRef<typeof OrbitControls> | null>(null);
  const isOrthoView = view !== 'step';

  // biome-ignore lint/correctness/useExhaustiveDependencies: `cameraKey` is the explicit re-frame trigger; the step hint and the width are read at that moment on purpose
  useLayoutEffect(() => {
    // The default camera is swapped when the projection changes: wait for the matching one.
    const isOrtho = camera instanceof OrthographicCameraImpl;
    if (isOrtho !== isOrthoView) return;
    if (interactive && !controls) return;
    const frame = fittedFrame(stepHintRef.current);
    userMovedRef.current = false;
    lookTargetRef.current.set(...frame.target);
    camera.position.set(...frame.position);
    camera.up.set(...frame.up);
    if (isOrtho && frame.zoom !== undefined) camera.zoom = frame.zoom;
    camera.lookAt(...frame.target);
    camera.updateProjectionMatrix();
    if (controls) {
      controls.target.set(...frame.target);
      controls.update();
    }
    invalidate();
  }, [camera, controls, view, cameraKey, isOrthoView, interactive, invalidate]);

  const [offsetX, offsetY] = offset ?? [0, 0];
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCameraImpl)) return;
    const { width, height } = size;
    if (offsetX === 0 && offsetY === 0) camera.clearViewOffset();
    else camera.setViewOffset(width, height, -offsetX * width, -offsetY * height, width, height);
    invalidate();
  }, [camera, size, offsetX, offsetY, invalidate]);

  // Follow the step cameras: glide (exponential damping) towards the shown step's framing and
  // keep rendering until there. Works paused too: a step change invalidates a first frame.
  const desired = useMemo(() => new Vector3(), []);
  useFrame((_, delta) => {
    if (!followStepCamera || isOrthoView || userMovedRef.current) return;
    const index = shownStepRef.current ?? stepIndex;
    const frame = fittedFrame(steps[index]?.pose.camera);
    const k = 1 - Math.exp(-Math.min(delta, MAX_DELTA_S) * CAMERA_FOLLOW_RATE);
    camera.position.lerp(desired.set(...frame.position), k);
    const look = lookTargetRef.current.lerp(desired.set(...frame.target), k);
    camera.lookAt(look);
    if (controls) {
      controls.target.copy(look);
      controls.update();
    }
    const remaining = camera.position.distanceTo(desired.set(...frame.position));
    if (remaining > 0.5) invalidate();
  });

  return (
    <>
      {isOrthoView ? (
        <OrthographicCamera makeDefault near={0.1} far={5000} />
      ) : (
        <PerspectiveCamera makeDefault fov={STEP_FOV} near={1} far={5000} />
      )}
      {dojo ? (
        <Dojo />
      ) : (
        <>
          <ambientLight intensity={0.7} />
          <directionalLight position={[200, 400, 300]} intensity={1.6} />
          <Tatami {...(tatamiColor ? { color: tatamiColor } : {})} />
        </>
      )}
      <FighterMesh
        fighter="me"
        ref={meRef}
        onJointPointerDown={pickMe}
        onSettled={settle?.me}
        selectedJoint={selectedJoint?.fighter === 'me' ? selectedJoint.joint : null}
      />
      <FighterMesh
        fighter="opponent"
        ref={opponentRef}
        onJointPointerDown={pickOpponent}
        onSettled={settle?.opponent}
        selectedJoint={selectedJoint?.fighter === 'opponent' ? selectedJoint.joint : null}
      />
      {ghostPose && (
        <>
          <FighterMesh fighter="me" variant="ghost" ref={ghostMeRef} />
          <FighterMesh fighter="opponent" variant="ghost" ref={ghostOpponentRef} />
        </>
      )}
      {interactive && (
        <OrbitControls
          ref={setControls}
          makeDefault
          // Orthographic axis views only pan and zoom.
          enableRotate={!isOrthoView}
          enableZoom={zoomable}
          enablePan={zoomable}
          onStart={() => {
            userMovedRef.current = true;
          }}
        />
      )}
      {children}
    </>
  );
}
