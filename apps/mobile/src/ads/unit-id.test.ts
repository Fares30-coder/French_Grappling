import { expect, it } from 'vitest';
import { bannerUnitId } from './unit-id';

it('never asks for real ads in development, nor for test ads in a release', () => {
  expect(bannerUnitId(true, 'test', 'real')).toBe('test');
  expect(bannerUnitId(false, 'test', 'real')).toBe('real');
  expect(bannerUnitId(false, 'test', '')).toBeNull();
  expect(bannerUnitId(false, 'test', undefined)).toBeNull();
});
