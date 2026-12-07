import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

const dir = join(import.meta.dirname, '..', '..', '.github', 'workflows');
const read = (name: string) => readFileSync(join(dir, name), 'utf8');

describe('workflows', () => {
  test('deploy build job is gated exactly on dispatch or SITE_LIVE', () => {
    expect(read('deploy.yml')).toContain(
      "if: github.event_name == 'workflow_dispatch' || vars.SITE_LIVE == 'true'",
    );
  });

  test('deploy declares exactly the three permissions it needs', () => {
    const text = read('deploy.yml');
    expect(text).toMatch(/^permissions:\n {2}contents: read\n {2}pages: write\n {2}id-token: write\n/m);
  });

  test('deploy runs on dispatch and on push to main, and deploy needs build', () => {
    const text = read('deploy.yml');
    expect(text).toMatch(/workflow_dispatch:/);
    expect(text).toMatch(/push:\n {4}branches: \[main\]/);
    expect(text).toMatch(/deploy:\n {4}needs: build/);
  });

  test('ci installs from the frozen lockfile and runs pnpm verify', () => {
    const text = read('ci.yml');
    expect(text).toContain('pnpm install --frozen-lockfile');
    expect(text).toMatch(/run: pnpm verify\b/);
    expect(text).toMatch(/^permissions:\n {2}contents: read\n/m);
  });

  test('no workflow uses pull_request_target', () => {
    const files = readdirSync(dir).filter((f) => /\.ya?ml$/.test(f));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(read(f), f).not.toContain('pull_request_target');
  });
});
