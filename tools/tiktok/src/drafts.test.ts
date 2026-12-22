import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  checkScopes,
  checkUploadUrl,
  chunkPlan,
  looksLikeVideo,
  pkcePair,
  printable,
} from './drafts';

const MB = 1024 * 1024;

describe('chunkPlan', () => {
  it('sends a video of 64 MB or less in one request', () => {
    for (const size of [1000, 5 * MB, 64 * MB]) {
      expect(chunkPlan(size)).toEqual({ chunkSize: size, chunks: [{ start: 0, end: size - 1 }] });
    }
  });

  it('follows the chunk rules above 64 MB', () => {
    for (const size of [64 * MB + 1, 300 * MB + 7]) {
      const { chunkSize, chunks } = chunkPlan(size);
      expect(chunks).toHaveLength(Math.floor(size / chunkSize));
      expect(chunkSize).toBeGreaterThanOrEqual(5 * MB);
      expect(chunkSize).toBeLessThanOrEqual(64 * MB);
      const last = chunks.at(-1);
      expect(last?.end).toBe(size - 1);
      expect((last?.end ?? 0) - (last?.start ?? 0) + 1).toBeLessThanOrEqual(128 * MB);
      chunks.forEach((c, i) => {
        expect(c.start).toBe(i * chunkSize);
      });
    }
  });

  it('rejects an empty file', () => {
    expect(() => chunkPlan(0)).toThrow();
  });
});

describe('pkcePair', () => {
  it('gives a 43-128 char verifier and its hex SHA-256', () => {
    const { verifier, challenge } = pkcePair();
    expect(verifier).toMatch(/^[A-Za-z0-9\-._~]{43,128}$/);
    expect(challenge).toBe(createHash('sha256').update(verifier).digest('hex'));
  });
});

describe('looksLikeVideo', () => {
  it('accepts mp4/mov and webm signatures, refuses the rest', () => {
    expect(looksLikeVideo(Buffer.from('\0\0\0\x20ftypisom', 'latin1'))).toBe(true);
    expect(looksLikeVideo(Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0]))).toBe(true);
    expect(looksLikeVideo(Buffer.from('not a video'))).toBe(false);
  });
});

describe('checkScopes', () => {
  it('needs video.upload and refuses video.publish', () => {
    expect(() => checkScopes('user.info.basic,video.upload')).not.toThrow();
    expect(() => checkScopes('user.info.basic')).toThrow(/video.upload/);
    expect(() => checkScopes('video.upload,video.publish')).toThrow(/video.publish/);
  });
});

describe('checkUploadUrl', () => {
  it('only allows https on *.tiktokapis.com', () => {
    expect(checkUploadUrl('https://open-upload.tiktokapis.com/upload?x=1').hostname).toBe(
      'open-upload.tiktokapis.com',
    );
    expect(() => checkUploadUrl('http://open-upload.tiktokapis.com/upload')).toThrow();
    expect(() => checkUploadUrl('https://evil.example/upload')).toThrow();
    expect(() => checkUploadUrl('https://tiktokapis.com.evil.example/')).toThrow();
    expect(() => checkUploadUrl('not a url ?secret=abc')).toThrow(/^malformed upload URL$/);
  });
});

describe('printable', () => {
  it('strips terminal escape sequences', () => {
    expect(printable('a\u001b[31mb')).toBe('a?[31mb');
  });
});
