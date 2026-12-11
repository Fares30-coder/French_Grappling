import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, type Page } from 'playwright';
import { loadTechnique, resolveTechniqueFile } from '../load';
import { type DevServer, startViteServer } from '../render/vite-server';
import { type FrameRequest, planVideo, type VideoSpec } from '../video/plan';

const USAGE = `Usage: pnpm video:render <spec.json> [--out file.mp4] [--server url] [--gl gpu|swiftshader] [--frames a-b]

Vertical video (1080x1920, 30 fps) of a technique, filmed frame by frame in the REAL viewer
(realistic body), with the texts of the spec. Frames are kept next to the video
(<out>-frames/), so a stopped run resumes where it was; delete that folder to redo them.
--out      default: the spec's path with .mp4
--gl       gpu (default, fast) or swiftshader (CPU, slow, for a machine without GPU)
--frames   only these frames (1-based, e.g. 1-90), no video: to check the framing
--clean    no texts and no cards: the bare animation, to dress up in an editing app (<spec>-clean.mp4)
--server   reuse a running Vite dev server of apps/web
Needs ffmpeg. First time only: pnpm --filter @tatamap/pose-kit exec playwright install chromium`;

function option(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

const args = process.argv.slice(2);
const flagValues = new Set(['--out', '--server', '--gl', '--frames']);
const target = args.find((a, i) => !a.startsWith('--') && !flagValues.has(args[i - 1] ?? ''));
if (!target || args.includes('--help')) {
  console.log(USAGE);
  process.exit(target ? 0 : 2);
}

const userCwd = process.env.INIT_CWD ?? process.cwd();
const specFile = path.resolve(userCwd, target);
const spec = JSON.parse(readFileSync(specFile, 'utf8')) as VideoSpec;
if (typeof spec.technique !== 'string' || !Array.isArray(spec.parts)) {
  console.error(`${specFile}: expected { "technique": "<slug>", "parts": [...] }`);
  process.exit(2);
}
const loaded = loadTechnique(resolveTechniqueFile(spec.technique));
if (!loaded.ok) {
  console.error(`INVALID  ${loaded.file}`);
  for (const e of loaded.errors) console.error(`  ${e}`);
  process.exit(1);
}
const { technique } = loaded;

const clean = args.includes('--clean');
const outFile = path.resolve(
  userCwd,
  option(args, '--out') ?? specFile.replace(/\.json$/, clean ? '-clean.mp4' : '.mp4'),
);
const framesDir = `${outFile.replace(/\.mp4$/, '')}-frames`;
mkdirSync(framesDir, { recursive: true });

const frames = clean
  ? planVideo(technique, { ...spec, parts: spec.parts.filter((p) => p.type === 'play') }).map(
      (f) => ({ ...f, texts: [] }),
    )
  : planVideo(technique, spec);
const fps = spec.fps ?? 30;
const range = option(args, '--frames')
  ?.split('-')
  .map((n) => Number.parseInt(n, 10));
const first = (range?.[0] ?? 1) - 1;
const last = Math.min(frames.length, range?.[1] ?? range?.[0] ?? frames.length);
console.log(`${technique.slug}: ${frames.length} frames, ${(frames.length / fps).toFixed(1)} s`);

const frameFile = (i: number) => path.join(framesDir, `${String(i + 1).padStart(5, '0')}.jpg`);
const done = (i: number) => existsSync(frameFile(i)) && statSync(frameFile(i)).size > 0;

// Shape of the globals of the capture page (apps/web/src/features/dev/VideoCapturePage.tsx).
type CaptureWindow = {
  __TATAMAP_VIDEO__?: unknown;
  __TATAMAP_VIDEO_CAPTURE__?: { frame: (request: FrameRequest) => Promise<void> };
};

async function capture(page: Page, request: FrameRequest): Promise<Buffer> {
  // A Vite dependency re-optimisation can reload the page once: wait for the API again and retry.
  for (let attempt = 0; ; attempt++) {
    try {
      await page.waitForFunction(
        () => (window as unknown as CaptureWindow).__TATAMAP_VIDEO_CAPTURE__ !== undefined,
        null,
        { timeout: 60_000 },
      );
      await page.evaluate(
        (r) => (window as unknown as CaptureWindow).__TATAMAP_VIDEO_CAPTURE__?.frame(r),
        request,
      );
      return await page.locator('#video-frame').screenshot({ type: 'jpeg', quality: 95 });
    } catch (error) {
      if (attempt >= 2) throw error;
      await page.waitForLoadState('load');
    }
  }
}

const GL_ARGS = {
  gpu: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
  swiftshader: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
} as const;
const gl = option(args, '--gl') === 'swiftshader' ? 'swiftshader' : 'gpu';

let server: DevServer | null = null;
process.once('SIGINT', () => {
  void server?.stop();
  process.exit(130);
});

try {
  const todo = Array.from({ length: last - first }, (_, k) => first + k).filter((i) => !done(i));
  if (todo.length > 0) {
    const reuseUrl = option(args, '--server');
    if (!reuseUrl) server = await startViteServer();
    const baseUrl = reuseUrl ?? server?.url ?? '';
    const browser = await chromium.launch({ args: [...GL_ARGS[gl]] });
    try {
      const context = await browser.newContext({
        viewport: { width: 540, height: 960 },
        deviceScaleFactor: 2,
      });
      const page = await context.newPage();
      page.on('pageerror', (e) => console.error(`page error: ${e.message}`));
      await page.addInitScript((data) => {
        (window as unknown as CaptureWindow).__TATAMAP_VIDEO__ = data;
      }, technique);
      await page.goto(`${baseUrl}/dev/video-capture`, { waitUntil: 'networkidle' });

      const start = Date.now();
      for (const [n, i] of todo.entries()) {
        const request = frames[i];
        if (!request) continue;
        writeFileSync(frameFile(i), await capture(page, request));
        if ((n + 1) % 100 === 0 || n + 1 === todo.length) {
          const perFrame = (Date.now() - start) / (n + 1);
          const left = ((todo.length - n - 1) * perFrame) / 60_000;
          console.log(
            `${n + 1}/${todo.length} frames (${perFrame.toFixed(0)} ms each, ~${left.toFixed(1)} min left)`,
          );
        }
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  await server?.stop();
}

if (range) {
  console.log(`Frames ${first + 1}-${last}: ${framesDir}`);
} else {
  const ffmpeg = spawnSync(
    'ffmpeg',
    [
      ...['-y', '-loglevel', 'error', '-framerate', String(fps)],
      ...['-i', path.join(framesDir, '%05d.jpg')],
      // A silent track: some phones and TikTok stall on uploads without audio.
      ...['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest'],
      // JPEG frames are full range: convert to the standard video range and a common level.
      ...['-vf', 'scale=in_range=full:out_range=tv,format=yuv420p'],
      ...[
        '-c:v',
        'libx264',
        '-preset',
        'slow',
        '-crf',
        '18',
        '-profile:v',
        'high',
        '-level',
        '4.1',
      ],
      ...['-c:a', 'aac', '-b:a', '128k'],
      ...['-movflags', '+faststart', outFile],
    ],
    { stdio: 'inherit' },
  );
  if (ffmpeg.status !== 0) {
    console.error('ffmpeg failed (is it installed?)');
    process.exit(1);
  }
  console.log(`\nVideo: ${outFile}`);
}
