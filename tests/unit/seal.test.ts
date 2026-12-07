import { expect, test } from 'vitest';
import { MAX_SEAL_TILT, sealTilt } from '../../src/lib/seal';

test('tilt is stable, bounded, in half-degree steps and never zero', () => {
  for (const s of ['alpha', 'beta', 'katazuke', 'delta', 'epsilon', 'a', '']) {
    const t = sealTilt(s);
    expect(sealTilt(s)).toBe(t);
    expect(Math.abs(t)).toBeLessThanOrEqual(MAX_SEAL_TILT);
    expect(Number.isInteger(t * 2)).toBe(true);
    expect(t).not.toBe(0);
  }
});
