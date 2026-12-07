import { expect, test } from 'vitest';
import { blend, contrastRatio } from '../../src/lib/color';

const navy = '#0D3651', flare = '#EB313F', silk = '#FFF7AE';

test('body pairs clear AA comfortably', () => {
  expect(contrastRatio(silk, navy)).toBeGreaterThan(11);
});

test('secondary tints stay at or above 4.5:1', () => {
  expect(contrastRatio(blend(silk, 0.66, navy), navy)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(blend(navy, 0.74, silk), silk)).toBeGreaterThanOrEqual(4.5);
});

test('flare is not text-safe on either ground', () => {
  expect(contrastRatio(flare, navy)).toBeLessThan(4.5);
  expect(contrastRatio(flare, silk)).toBeLessThan(4.5);
});
