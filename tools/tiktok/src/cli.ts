// Sends rendered videos (pnpm video:render) to the TikTok inbox of the Tatamap account as
// drafts. Sound and caption are added in the TikTok app before posting: the API takes
// neither for a draft, and this tool never posts directly.
//
// Secrets live outside the repo, mode 600, refused otherwise:
//   ~/.config/tatamap/tiktok-app.json   {"client_key": "...", "client_secret": "..."}
//   ~/.config/tatamap/tiktok-token.json written by --connect, rewritten on every refresh
//                                       (TikTok rotates the refresh token). Never printed.
import { execFile } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { closeSync, constants, fsyncSync, openSync, readSync, writeSync } from 'node:fs';
import { mkdir, open, readFile, realpath, rename, stat, unlink } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  CONTENT_TYPES,
  checkScopes,
  checkUploadUrl,
  chunkPlan,
  looksLikeVideo,
  MAX_DRAFTS,
  pkcePair,
  printable,
  SCOPE,
} from './drafts';

const USAGE = `Usage: pnpm tiktok:draft <video.mp4> [...]   (5 at most: TikTok's draft cap over 24 h)
       pnpm tiktok:draft --connect                (once, then every 180 days)
       pnpm tiktok:draft --status <publish_id>`;

const CONFIG = path.join(homedir(), '.config/tatamap');
const APP_FILE = process.env.TIKTOK_APP ?? path.join(CONFIG, 'tiktok-app.json');
const TOKEN_FILE = path.join(CONFIG, 'tiktok-token.json');
const AUTHORIZE = 'https://www.tiktok.com/v2/auth/authorize/';
const API = 'https://open.tiktokapis.com/v2';
const INIT_DRAFT = '/post/publish/inbox/video/init/'; // drafts only, never Direct Post
// Register exactly this in Login Kit (Desktop) > Redirect URI.
const PORT = 3456;
const REDIRECT = `http://127.0.0.1:${PORT}/callback/`;
const USER_AGENT = 'tatamap-tools/1.0';

interface App {
  client_key: string;
  client_secret: string;
}
interface Token {
  access_token: string;
  refresh_token: string;
  expires: number;
  refresh_expires: number;
}

class Fail extends Error {}

// --- Secret files -------------------------------------------------------------

/** Checks a secret file and returns its real path, the one to read. */
async function checkSecretFile(file: string): Promise<string> {
  const real = await realpath(file);
  if (real.startsWith(path.join(homedir(), 'projet') + path.sep)) {
    throw new Fail(`${file} is inside a repository: move it to ${CONFIG}`);
  }
  const s = await stat(real);
  if (s.uid !== process.getuid?.()) throw new Fail(`${file} is not owned by the current user`);
  if (s.mode & 0o077) throw new Fail(`${file} must be mode 600: chmod 600 ${file}`);
  return real;
}

/** JSON.parse quotes part of the input in its error message: never let it print a secret. */
function parseSecret<T>(text: string, file: string): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Fail(`${file}: invalid JSON (content not shown)`);
  }
}

async function checkConfigDir(): Promise<void> {
  await mkdir(CONFIG, { recursive: true, mode: 0o700 });
  const s = await stat(CONFIG);
  if (s.uid !== process.getuid?.() || s.mode & 0o077) {
    throw new Fail(`${CONFIG} must be owned by you and mode 700: chmod 700 ${CONFIG}`);
  }
}

async function readApp(): Promise<App> {
  let real: string;
  try {
    real = await checkSecretFile(APP_FILE);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Fail(`TikTok app credentials missing: ${APP_FILE} (README, Brouillons TikTok)`);
    }
    throw e;
  }
  const app = parseSecret<Partial<App>>(await readFile(real, 'utf8'), APP_FILE);
  if (typeof app.client_key !== 'string' || typeof app.client_secret !== 'string') {
    throw new Fail(`${APP_FILE}: client_key and client_secret expected`);
  }
  return app as App;
}

/** Writes the token file atomically, mode 600 from creation, flushed to disk. */
async function writeToken(token: Token): Promise<void> {
  await checkConfigDir();
  const tmp = `${TOKEN_FILE}.tmp`;
  await unlink(tmp).catch(() => {});
  const fd = openSync(
    tmp,
    constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW,
    0o600,
  );
  try {
    writeSync(fd, JSON.stringify(token));
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  await rename(tmp, TOKEN_FILE);
  // Flush the rename too: after a power cut, the old refresh token would no longer be valid.
  const dir = openSync(CONFIG, 'r');
  try {
    fsyncSync(dir);
  } finally {
    closeSync(dir);
  }
}

// --- HTTP -----------------------------------------------------------------------

/** fetch that never follows a redirect, so the Authorization header never leaves TikTok. */
function call(url: string, init: RequestInit, timeoutMs = 120_000): Promise<Response> {
  return fetch(url, {
    ...init,
    redirect: 'error',
    headers: { 'User-Agent': USER_AGENT, ...init.headers },
    signal: AbortSignal.timeout(timeoutMs),
  });
}

async function tokenRequest(fields: Record<string, string>): Promise<Token> {
  const res = await call(`${API}/oauth/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, string | number>;
  if (!res.ok || typeof data.access_token !== 'string') {
    // Error fields only: the body may carry tokens.
    throw new Fail(
      `token refused (${res.status}): ${printable(data.error)} ${printable(data.error_description)}`,
    );
  }
  checkScopes(String(data.scope ?? ''));
  const now = Date.now() / 1000;
  return {
    access_token: data.access_token,
    refresh_token: String(data.refresh_token),
    expires: now + Number(data.expires_in) - 60,
    refresh_expires: now + Number(data.refresh_expires_in),
  };
}

async function api<T>(route: string, token: string, body: unknown): Promise<T> {
  const res = await call(`${API}${route}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as {
    data?: T;
    error?: { code?: string; message?: string; log_id?: string };
  };
  if (!res.ok || json.error?.code !== 'ok' || !json.data) {
    const e = json.error ?? {};
    throw new Fail(
      `${route}: ${res.status} ${printable(e.code)} ${printable(e.message)} (log_id ${printable(e.log_id)})`,
    );
  }
  return json.data;
}

// --- Connection (Login Kit Desktop, PKCE) ------------------------------------------

function sameString(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

async function connect(): Promise<void> {
  const app = await readApp();
  const { verifier, challenge } = pkcePair();
  const state = randomBytes(32).toString('base64url');
  const url = `${AUTHORIZE}?${new URLSearchParams({
    client_key: app.client_key,
    scope: SCOPE,
    response_type: 'code',
    redirect_uri: REDIRECT,
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  })}`;

  const answer = await new Promise<URLSearchParams>((resolve, reject) => {
    const server = createServer((req, res) => {
      const u = new URL(req.url ?? '/', REDIRECT);
      // Stray request (wrong path or state): ignored, keep waiting.
      if (u.pathname !== '/callback/' || !sameString(u.searchParams.get('state') ?? '', state)) {
        res.writeHead(400).end();
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Tatamap : connexion reçue, tu peux fermer cet onglet.');
      clearTimeout(timer);
      server.close();
      resolve(u.searchParams);
    });
    server.requestTimeout = 5_000; // a silent connection cannot hold the wait
    server.headersTimeout = 5_000;
    const timer = setTimeout(() => {
      server.close();
      reject(new Fail('no answer from TikTok within 5 minutes'));
    }, 300_000);
    server.on('error', reject);
    server.listen(PORT, '127.0.0.1', () => {
      console.log('Opening TikTok in the browser to authorize the app…');
      execFile('open', [url]);
    });
  });

  const error = answer.get('error');
  if (error) {
    throw new Fail(
      `authorization refused: ${printable(error)} ${printable(answer.get('error_description'))}`,
    );
  }
  const code = answer.get('code');
  if (!code) throw new Fail('no code in TikTok answer');
  await writeToken(
    await tokenRequest({
      client_key: app.client_key,
      client_secret: app.client_secret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: REDIRECT,
      code_verifier: verifier,
    }),
  );
  console.log(`Connected. Tokens saved in ${TOKEN_FILE} (600).`);
}

async function validToken(): Promise<string> {
  let real: string;
  try {
    real = await checkSecretFile(TOKEN_FILE);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Fail('not connected yet: pnpm tiktok:draft --connect');
    }
    throw e;
  }
  const token = parseSecret<Token>(await readFile(real, 'utf8'), TOKEN_FILE);
  const valid =
    typeof token.access_token === 'string' &&
    typeof token.refresh_token === 'string' &&
    Number.isFinite(token.expires) &&
    Number.isFinite(token.refresh_expires);
  if (!valid) throw new Fail(`${TOKEN_FILE}: incomplete, run --connect`);
  const now = Date.now() / 1000;
  if (now < token.expires) return token.access_token;
  if (now >= token.refresh_expires) throw new Fail('connection expired (180 days): run --connect');
  const app = await readApp();
  const fresh = await tokenRequest({
    client_key: app.client_key,
    client_secret: app.client_secret,
    grant_type: 'refresh_token',
    refresh_token: token.refresh_token,
  });
  await writeToken(fresh); // the old refresh token is no longer valid
  return fresh.access_token;
}

// --- Upload -------------------------------------------------------------------------

async function checkVideo(file: string): Promise<void> {
  const type = CONTENT_TYPES[path.extname(file).toLowerCase()];
  const s = await stat(file).catch(() => null);
  if (!type || !s?.isFile()) throw new Fail(`${file}: .mp4, .mov or .webm file not found`);
  const head = Buffer.alloc(12);
  const fd = openSync(file, 'r');
  try {
    readSync(fd, head, 0, 12, 0);
  } finally {
    closeSync(fd);
  }
  if (!looksLikeVideo(head)) throw new Fail(`${file}: not an mp4, mov or webm video`);
}

async function upload(file: string, token: string): Promise<string> {
  const size = (await stat(file)).size;
  const { chunkSize, chunks } = chunkPlan(size);
  const data = await api<{ publish_id: string; upload_url: string }>(INIT_DRAFT, token, {
    source_info: {
      source: 'FILE_UPLOAD',
      video_size: size,
      chunk_size: chunkSize,
      total_chunk_count: chunks.length,
    },
  });
  const uploadUrl = checkUploadUrl(data.upload_url);
  const type = CONTENT_TYPES[path.extname(file).toLowerCase()] ?? 'video/mp4';
  const handle = await open(file, 'r');
  try {
    for (const [i, { start, end }] of chunks.entries()) {
      const bytes = Buffer.alloc(end - start + 1);
      const { bytesRead } = await handle.read(bytes, 0, bytes.length, start);
      if (bytesRead !== bytes.length) throw new Fail(`${file} changed while being sent`);
      for (let attempt = 0; ; attempt++) {
        // No Authorization header here: the upload URL carries its own credentials.
        const res = await call(
          uploadUrl.href,
          {
            method: 'PUT',
            headers: { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}` },
            body: bytes,
          },
          Math.max(120_000, bytes.length / 100), // at least ~100 kB/s
        );
        await res.body?.cancel(); // free the socket, the body is empty anyway
        if (res.status === 201 || res.status === 206) break;
        if (res.status < 500 || attempt === 2) {
          throw new Fail(`chunk ${i + 1}/${chunks.length} refused: ${res.status}`);
        }
        await sleep(2000 * 2 ** attempt);
      }
      console.log(`  chunk ${i + 1}/${chunks.length} sent`);
    }
  } finally {
    await handle.close();
  }
  return data.publish_id;
}

async function status(publishId: string, token: string, wait = true): Promise<string> {
  const deadline = Date.now() + 300_000;
  for (;;) {
    const data = await api<{ status: string; fail_reason?: string }>(
      '/post/publish/status/fetch/',
      token,
      { publish_id: publishId },
    );
    if (data.status === 'FAILED') throw new Fail(`TikTok failed: ${printable(data.fail_reason)}`);
    const done = ['SEND_TO_USER_INBOX', 'PUBLISH_COMPLETE'].includes(data.status);
    if (!wait || done || Date.now() > deadline) return data.status;
    await sleep(5000);
  }
}

// --- Main -----------------------------------------------------------------------------

async function main(args: string[]): Promise<void> {
  if (args.length === 0 || args.includes('--help')) {
    console.log(USAGE);
    return;
  }
  if (args[0] === '--connect') return connect();
  if (args[0] === '--status') {
    const id = args[1];
    if (!id) throw new Fail(USAGE);
    console.log(printable(await status(id, await validToken(), false)));
    return;
  }
  if (args.some((a) => a.startsWith('--'))) throw new Fail(USAGE);
  if (args.length > MAX_DRAFTS) {
    throw new Fail(`${MAX_DRAFTS} videos at most (TikTok's cap of unposted drafts over 24 h)`);
  }
  // pnpm runs this from tools/tiktok: resolve paths from where the command was typed.
  const userCwd = process.env.INIT_CWD ?? process.cwd();
  const files = args.map((a) => path.resolve(userCwd, a));
  for (const file of files) await checkVideo(file);

  const token = await validToken();
  for (const [i, file] of files.entries()) {
    if (i > 0) await sleep(11_000); // 6 uploads per minute at most
    console.log(`${path.basename(file)}:`);
    const publishId = await upload(file, token);
    const s = await status(publishId, token);
    const where = s === 'SEND_TO_USER_INBOX' ? 'in the TikTok inbox' : printable(s);
    console.log(`  ${where} (publish_id ${printable(publishId)})`);
  }
  console.log('Open TikTok > Inbox: add the sound and caption, then post.');
}

// Message only, never util.inspect: an error may carry a signed upload URL or a token.
main(process.argv.slice(2)).catch((e: unknown) => {
  const message = e instanceof Error ? e.message : String(e);
  const cause = e instanceof Error && e.cause instanceof Error ? ` (${e.cause.message})` : '';
  console.error(printable(message + cause));
  process.exit(1);
});
