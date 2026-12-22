// Pure helpers for the TikTok draft upload (Content Posting API, inbox mode).
// No I/O here, so every rule TikTok documents is unit-tested in drafts.test.ts.
import { createHash, randomBytes } from 'node:crypto';

export const SCOPE = 'video.upload';
/** Direct Post scope: a token carrying it is refused, drafts only. */
export const FORBIDDEN_SCOPE = 'video.publish';
/** TikTok: at most 5 unposted drafts per account over 24 h. */
export const MAX_DRAFTS = 5;

const MB = 1024 * 1024;
const SINGLE_UPLOAD_MAX = 64 * MB;
const CHUNK = 10 * MB;

export const CONTENT_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
};

export interface Chunk {
  start: number;
  end: number; // inclusive
}

/**
 * Chunk plan following TikTok's rules: up to 64 MB in one request; above, chunks of
 * 5 to 64 MB, total_chunk_count = floor(size / chunk_size), the last one taking the rest.
 */
export function chunkPlan(size: number): { chunkSize: number; chunks: Chunk[] } {
  if (!Number.isInteger(size) || size <= 0) throw new Error('empty or invalid video size');
  const chunkSize = size <= SINGLE_UPLOAD_MAX ? size : CHUNK;
  const count = Math.floor(size / chunkSize);
  const chunks: Chunk[] = [];
  for (let i = 0; i < count; i++) {
    const start = i * chunkSize;
    chunks.push({ start, end: i === count - 1 ? size - 1 : start + chunkSize - 1 });
  }
  return { chunkSize, chunks };
}

/** PKCE pair. TikTok's desktop flow wants the SHA-256 in hex, not RFC 7636 base64url. */
export function pkcePair(): { verifier: string; challenge: string } {
  const verifier = randomBytes(64).toString('base64url').slice(0, 86); // 43-128 chars
  return { verifier, challenge: createHash('sha256').update(verifier).digest('hex') };
}

/** Signature check: "ftyp" box (mp4, mov) or EBML header (webm). */
export function looksLikeVideo(head: Uint8Array): boolean {
  const ftyp = head.length >= 8 && Buffer.from(head.subarray(4, 8)).toString('latin1') === 'ftyp';
  const ebml =
    head.length >= 4 &&
    head[0] === 0x1a &&
    head[1] === 0x45 &&
    head[2] === 0xdf &&
    head[3] === 0xa3;
  return ftyp || ebml;
}

/** Throws unless the granted scopes allow drafts and nothing more dangerous. */
export function checkScopes(scope: string): void {
  const scopes = scope.split(',').map((s) => s.trim());
  if (!scopes.includes(SCOPE)) throw new Error(`scope ${SCOPE} not granted: run --connect again`);
  if (scopes.includes(FORBIDDEN_SCOPE)) {
    throw new Error(
      `scope ${FORBIDDEN_SCOPE} granted: remove it from the TikTok app (drafts only), then --connect`,
    );
  }
}

/** The upload URL comes from TikTok; refuse anything that is not https on *.tiktokapis.com. */
export function checkUploadUrl(url: string): URL {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    throw new Error('malformed upload URL'); // never echo it: it works as an upload credential
  }
  if (u.protocol !== 'https:' || !u.hostname.endsWith('.tiktokapis.com')) {
    throw new Error('unexpected upload URL (not https://*.tiktokapis.com)');
  }
  return u;
}

/** Makes text from the network safe to print (no terminal escape sequences). */
export function printable(value: unknown): string {
  const isControl = (c: number) => c < 0x20 || (c >= 0x7f && c <= 0x9f);
  return Array.from(String(value ?? ''), (ch) => (isControl(ch.charCodeAt(0)) ? '?' : ch))
    .join('')
    .slice(0, 300);
}
