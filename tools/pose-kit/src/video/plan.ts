import {
  type ContentTechnique,
  type CurrentPose,
  DEFAULT_HOLD_MS,
  FIGHTERS,
  interpolatePose,
  JOINTS_V2_21,
  smoothstep,
} from '@tatamap/shared';

/**
 * Frame-by-frame plan of a short vertical video of a technique (TikTok, Reels, Shorts): which
 * moment of the animation, which camera and which texts each frame shows. Pure: the CLI renders
 * the plan with the real viewer (apps/web/src/features/dev/VideoCapturePage.tsx).
 */

export type Vec3 = [number, number, number];

/** Same shape as VideoText / VideoFrameRequest of the capture page. */
export type VideoText = {
  /** `**word**` is drawn in the accent color. */
  text: string;
  top: number;
  size: number;
  color?: string;
  box?: boolean;
  /** Animation state (default fully shown): opacity 0..1, vertical offset in px, scale. */
  opacity?: number;
  dy?: number;
  scale?: number;
};
export type FrameRequest = {
  timeMs: number;
  camera: { position: Vec3; target: Vec3; fov: number };
  texts: VideoText[];
  card?: string;
};

export type PlayPart = {
  type: 'play';
  /** Playback speed (0.55 = slow motion). Default 1. */
  speed?: number;
  /** Turns the steps' suggested cameras around the vertical axis, in degrees. Default 0. */
  yawDeg?: number;
  /** Title at the top (omit when the spec has `overlays`). */
  title?: string;
  /** Replaces the title during the first seconds (the hook). */
  hook?: { text: string; seconds: number };
  /** `steps`: "n. step title" as the steps go by; `keyPoints`: the key points one after the other. */
  captions?: 'steps' | 'keyPoints' | 'none';
};

export type CardText = VideoText & { fromSeconds?: number };
export type CardPart = { type: 'card'; seconds: number; background?: string; texts: CardText[] };

/** A text shown from `from` to `to` (seconds of the whole video), animated in and out. */
export type Overlay = {
  from: number;
  to: number;
  text: string;
  size?: number;
  top?: number;
  /** Pops in with a small bounce instead of sliding up (the call to action). */
  bounce?: boolean;
};

export type SafeFrame = { left: number; right: number; bottom: number; top: number };

export type VideoSpec = {
  technique: string;
  fps?: number;
  /** Timed texts over the whole video (replaces titles and captions). */
  overlays?: Overlay[];
  /** Where the fighters must fit, in NDC (default SAFE_NDC); move them down when texts sit at the top. */
  frame?: Partial<SafeFrame>;
  parts: Array<PlayPart | CardPart>;
};

export const VIDEO_FPS = 30;
/** The viewer's vertical field of view (TechniqueScene). */
export const VIDEO_FOV_DEG = 40;
/** Portrait frame of the capture page (CSS px). */
export const VIDEO_ASPECT = 540 / 960;
/**
 * Where the fighters must fit, in normalized device coordinates (-1..1, y up): between the title
 * (top ~19 %) and the captions (from ~64 %), away from the sides that TikTok covers with buttons.
 */
export const SAFE_NDC: SafeFrame = { left: -0.86, right: 0.86, bottom: -0.28, top: 0.62 };
/** Extra room around each joint for the body's volume (cm). */
const BODY_PAD_CM = 16;
/** Camera smoothing window, in seconds on each side of a frame. */
const SMOOTH_S = 0.6;

const DEFAULT_CARD = '#0b1a1e';
const TEXT_SIZES = { title: 40, hook: 29, caption: 26, keyPoint: 22 } as const;
const TOPS = { title: 0.115, caption: 0.73 } as const;

type Sample = { from: number; to: number; t: number };

/** Same timeline as the viewer (apps/web/src/features/viewer/timeline.ts), without the loop. */
export function techniqueTimeline(
  steps: ReadonlyArray<{ transitionMs: number }>,
  holdMs = DEFAULT_HOLD_MS,
) {
  const segments: Array<{ from: number; to: number; startMs: number; durationMs: number }> = [];
  let cursor = 0;
  steps.forEach((step, i) => {
    if (i > 0) {
      segments.push({ from: i - 1, to: i, startMs: cursor, durationMs: step.transitionMs });
      cursor += step.transitionMs;
    }
    segments.push({ from: i, to: i, startMs: cursor, durationMs: holdMs });
    cursor += holdMs;
  });
  const totalMs = cursor;
  const sample = (ms: number): Sample => {
    const time = Math.min(Math.max(ms, 0), totalMs);
    const seg = segments.find((s) => time < s.startMs + s.durationMs) ?? segments.at(-1);
    if (!seg) return { from: 0, to: 0, t: 0 };
    if (seg.from === seg.to) return { from: seg.from, to: seg.to, t: 0 };
    return { from: seg.from, to: seg.to, t: Math.min(1, (time - seg.startMs) / seg.durationMs) };
  };
  return { totalMs, sample };
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const addv = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec3): Vec3 => mul(a, 1 / Math.max(Math.hypot(...a), 1e-9));
const lerp = (a: Vec3, b: Vec3, s: number): Vec3 => addv(a, mul(sub(b, a), s));

function rotateY(v: Vec3, deg: number): Vec3 {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
}

function posePoints(pose: CurrentPose): Vec3[] {
  const out: Vec3[] = [];
  for (const id of FIGHTERS) {
    const fighter = pose.fighters[id] as Record<string, readonly number[]>;
    for (const joint of JOINTS_V2_21) {
      const p = fighter[joint];
      if (p) out.push([p[0] ?? 0, p[1] ?? 0, p[2] ?? 0]);
    }
  }
  return out;
}

/**
 * Camera looking along `dir` (unit, from target to camera) that fits `points` inside SAFE_NDC:
 * the distance is the smallest that fits, then the camera slides up or down so the fighters sit in
 * the middle of the safe band. Returns the target and the distance.
 */
export function fitCamera(
  points: ReadonlyArray<Vec3>,
  dir: Vec3,
  safe: SafeFrame = SAFE_NDC,
): { target: Vec3; distance: number } {
  const lo: Vec3 = [Infinity, Infinity, Infinity];
  const hi: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const p of points)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k] as number, p[k] as number);
      hi[k] = Math.max(hi[k] as number, p[k] as number);
    }
  const center = mul(addv(lo, hi), 0.5);
  const tanV = Math.tan(((VIDEO_FOV_DEG / 2) * Math.PI) / 180);
  const tanH = tanV * VIDEO_ASPECT;
  const forward = mul(dir, -1);
  const right = unit(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);

  const extents = (distance: number) => {
    const eye = addv(center, mul(dir, distance));
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of points) {
      const rel = sub(p, eye);
      const z = Math.max(dot(rel, forward), 1);
      const x = dot(rel, right);
      const y = dot(rel, up);
      minX = Math.min(minX, (x - BODY_PAD_CM) / z / tanH);
      maxX = Math.max(maxX, (x + BODY_PAD_CM) / z / tanH);
      minY = Math.min(minY, (y - BODY_PAD_CM) / z / tanV);
      maxY = Math.max(maxY, (y + BODY_PAD_CM) / z / tanV);
    }
    return { minX, maxX, minY, maxY };
  };
  const fits = (d: number) => {
    const e = extents(d);
    const halfX = (e.maxX - e.minX) / 2;
    return (
      halfX <= safe.right - (safe.left + safe.right) / 2 &&
      e.maxY - e.minY <= safe.top - safe.bottom
    );
  };
  let near = 60;
  let far = 3000;
  for (let i = 0; i < 40; i++) {
    const mid = (near + far) / 2;
    if (fits(mid)) far = mid;
    else near = mid;
  }
  const distance = far;
  const e = extents(distance);
  // Slide along the screen axes so the box is centered in the safe band.
  const wantY = (safe.top + safe.bottom) / 2;
  const wantX = (safe.left + safe.right) / 2;
  const dy = ((e.maxY + e.minY) / 2 - wantY) * distance * tanV;
  const dx = ((e.maxX + e.minX) / 2 - wantX) * distance * tanH;
  return { target: addv(center, addv(mul(up, dy), mul(right, dx))), distance };
}

function smoothSeries(values: number[], radius: number, reduce: 'mean' | 'max'): number[] {
  return values.map((_, i) => {
    let acc = reduce === 'max' ? -Infinity : 0;
    let n = 0;
    for (let j = Math.max(0, i - radius); j <= Math.min(values.length - 1, i + radius); j++) {
      const v = values[j] as number;
      acc = reduce === 'max' ? Math.max(acc, v) : acc + v;
      n += 1;
    }
    return reduce === 'max' ? acc : acc / n;
  });
}

function playFrames(
  technique: ContentTechnique,
  part: PlayPart,
  fps: number,
  safe: SafeFrame,
): FrameRequest[] {
  const speed = part.speed ?? 1;
  const timeline = techniqueTimeline(technique.steps);
  const count = Math.round((timeline.totalMs / speed / 1000) * fps);
  const steps = technique.steps;
  const raw = Array.from({ length: count }, (_, f) => {
    const timeMs = (f / fps) * 1000 * speed;
    const { from, to, t } = timeline.sample(timeMs);
    const a = steps[from]?.pose;
    const b = steps[to]?.pose;
    if (!a || !b) throw new Error(`no pose at step ${from + 1}`);
    const pose = t === 0 ? a : interpolatePose(a, b, t);
    const hintA = a.camera ?? { position: [170, 170, 300] as Vec3, target: [0, 40, 20] as Vec3 };
    const hintB = b.camera ?? hintA;
    const dirA = unit(sub(hintA.position as Vec3, hintA.target as Vec3));
    const dirB = unit(sub(hintB.position as Vec3, hintB.target as Vec3));
    const dir = unit(rotateY(lerp(dirA, dirB, smoothstep(t)), part.yawDeg ?? 0));
    return { timeMs, step: t > 0 ? to : from, dir, ...fitCamera(posePoints(pose), dir, safe) };
  });

  // Smooth the framing: the widest distance nearby (never crop), then averages.
  const radius = Math.round(SMOOTH_S * fps);
  const distance = smoothSeries(
    smoothSeries(
      raw.map((r) => r.distance),
      radius,
      'max',
    ),
    radius,
    'mean',
  );
  const target = [0, 1, 2].map((k) =>
    smoothSeries(
      raw.map((r) => r.target[k] as number),
      radius,
      'mean',
    ),
  );

  const keyPoints = technique.keyPoints;
  return raw.map((r, f) => {
    const tgt: Vec3 = [target[0]?.[f] ?? 0, target[1]?.[f] ?? 0, target[2]?.[f] ?? 0];
    const position = addv(tgt, mul(r.dir, distance[f] ?? 0));
    const seconds = f / fps;
    const texts: VideoText[] = [];
    if (part.hook && seconds < part.hook.seconds) {
      texts.push({ text: part.hook.text, top: TOPS.title, size: TEXT_SIZES.hook, box: true });
    } else if (part.title) {
      texts.push({ text: part.title, top: TOPS.title, size: TEXT_SIZES.title });
    }
    if (part.captions === 'steps') {
      const step = steps[r.step];
      if (step)
        texts.push({
          text: `${r.step + 1}. ${step.title}`,
          top: TOPS.caption,
          size: TEXT_SIZES.caption,
          box: true,
        });
    } else if (part.captions === 'keyPoints' && keyPoints.length > 0) {
      const k = Math.min(keyPoints.length - 1, Math.floor((f / count) * keyPoints.length));
      texts.push({
        text: `Point clé ${k + 1}/${keyPoints.length}\n${keyPoints[k]}`,
        top: TOPS.caption,
        size: TEXT_SIZES.keyPoint,
        box: true,
      });
    }
    return { timeMs: r.timeMs, camera: { position, target: tgt, fov: VIDEO_FOV_DEG }, texts };
  });
}

function cardFrames(part: CardPart, fps: number, last: FrameRequest | undefined): FrameRequest[] {
  const count = Math.round(part.seconds * fps);
  const camera = last?.camera ?? {
    position: [170, 170, 300] as Vec3,
    target: [0, 40, 20] as Vec3,
    fov: VIDEO_FOV_DEG,
  };
  return Array.from({ length: count }, (_, f) => ({
    timeMs: last?.timeMs ?? 0,
    camera,
    card: part.background ?? DEFAULT_CARD,
    texts: part.texts
      .filter((t) => f / fps >= (t.fromSeconds ?? 0))
      .map(({ fromSeconds: _, ...t }) => t),
  }));
}

/** Every frame of the video, in order. */
const ENTER_S = 0.3;
const EXIT_S = 0.2;
const BOUNCE_S = 0.45;
const OVERLAY = { size: 26, top: 0.2 } as const;

const easeOut = (x: number) => 1 - (1 - x) ** 3;

/** An overlay's animated state at `seconds`, or null when it is not on screen. */
export function overlayAt(o: Overlay, seconds: number, videoEnd: number): VideoText | null {
  if (seconds < o.from || seconds >= o.to) return null;
  const enter = Math.min(1, (seconds - o.from) / ENTER_S);
  // No exit fade when the text lasts until the end of the video.
  const exit = o.to >= videoEnd ? 1 : Math.min(1, (o.to - seconds) / EXIT_S);
  const base = { text: o.text, top: o.top ?? OVERLAY.top, size: o.size ?? OVERLAY.size, box: true };
  if (o.bounce) {
    const x = Math.min(1, (seconds - o.from) / BOUNCE_S);
    // 0.6 -> 1.08 -> 1: overshoot then settle.
    const scale = x < 0.6 ? 0.6 + (0.48 * x) / 0.6 : 1.08 - (0.08 * (x - 0.6)) / 0.4;
    return { ...base, opacity: Math.min(enter, exit), scale };
  }
  return { ...base, opacity: Math.min(easeOut(enter), exit), dy: 18 * (1 - easeOut(enter)) };
}

export function planVideo(technique: ContentTechnique, spec: VideoSpec): FrameRequest[] {
  const fps = spec.fps ?? VIDEO_FPS;
  const safe = { ...SAFE_NDC, ...spec.frame };
  const frames: FrameRequest[] = [];
  for (const part of spec.parts) {
    frames.push(
      ...(part.type === 'play'
        ? playFrames(technique, part, fps, safe)
        : cardFrames(part, fps, frames.at(-1))),
    );
  }
  const overlays = spec.overlays ?? [];
  if (overlays.length === 0) return frames;
  const end = frames.length / fps;
  return frames.map((frame, f) => ({
    ...frame,
    texts: [...frame.texts, ...overlays.flatMap((o) => overlayAt(o, f / fps, end) ?? [])],
  }));
}
