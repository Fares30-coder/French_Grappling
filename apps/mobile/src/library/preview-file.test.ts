import { STARTER_POSE } from '@tatamap/shared';
import { expect, it } from 'vitest';
import { imageBase64, previewFileName } from './preview-file';

it('names a preview after its technique and its pose', () => {
  const name = previewFileName('ciseau', STARTER_POSE);
  expect(name).toMatch(/^ciseau--1-[0-9a-f]+$/);
  expect(previewFileName('ciseau', structuredClone(STARTER_POSE))).toBe(name);

  const moved = structuredClone(STARTER_POSE);
  moved.fighters.me.head[0] += 1;
  expect(previewFileName('ciseau', moved)).not.toBe(name);
});

it('reads only image data URLs', () => {
  expect(imageBase64('data:image/png;base64,iVBORw0KGgo=')).toBe('iVBORw0KGgo=');
  expect(imageBase64('data:,')).toBeNull();
  expect(imageBase64('data:text/html;base64,AAAA')).toBeNull();
});
