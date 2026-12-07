import { describe, expect, it } from 'vitest';
import { checkLinks } from '../../scripts/check-links.mjs';
import { buildFixture } from './helpers';

describe('links in the content-all build', () => {
  it('every site-relative href and src resolves, every fragment exists, nothing loads from another origin', async () => {
    const { outDir, code, output } = await buildFixture('content-all');
    expect(code, output).toBe(0);
    const { checked, problems } = checkLinks(outDir);
    expect(checked).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  });
});
