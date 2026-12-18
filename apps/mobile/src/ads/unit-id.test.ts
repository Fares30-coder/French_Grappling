import { expect, it } from 'vitest';
import { bannerUnitId, hasAdChoices } from './unit-id';

it('never asks for real ads in development, nor for test ads in a release', () => {
  expect(bannerUnitId(true, 'test', 'real')).toBe('test');
  expect(bannerUnitId(false, 'test', 'real')).toBe('real');
  expect(bannerUnitId(false, 'test', '')).toBeNull();
  expect(bannerUnitId(false, 'test', undefined)).toBeNull();
});

it('offers ad choices only when this build can show an ad', () => {
  const withoutBanner = bannerUnitId(false, 'test', undefined);
  expect(hasAdChoices(withoutBanner, 'free')).toBe(false);
  expect(hasAdChoices('real', 'free')).toBe(true);
  expect(hasAdChoices('real', 'owned')).toBe(false);
  expect(hasAdChoices('real', 'unknown')).toBe(false);
});
