import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { projectRoot, type FixtureBuild } from './helpers';

const astroBin = join(projectRoot, 'node_modules', 'astro', 'bin', 'astro.mjs');

// The build must see a plain production environment: no drafts, and none of the test runner's variables.
function buildEnv(name: string, extra: Record<string, string>): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, CONTENT_ROOT: `tests/fixtures/${name}` };
  for (const key of Object.keys(env)) {
    if (key === 'PREVIEW_DRAFTS' || key === 'NODE_ENV' || key === 'TEST' || key.startsWith('VITEST')) delete env[key];
  }
  return { ...env, ...extra };
}

/**
 * The single definition of how a fixture is built: `astro build --force --outDir .tmp/dist-<name>`
 * with `CONTENT_ROOT=tests/fixtures/<name>`. Used by the Vitest and the Playwright global setups.
 * A failed build is returned with its exit code; its output is never printed here.
 * `variant` adds environment variables for a variant build, written to .tmp/dist-<name>-<variant>.
 */
export function buildFixtureSync(name: string, variant?: { suffix: string; env: Record<string, string> }): FixtureBuild {
  const outDir = join(projectRoot, '.tmp', `dist-${name}${variant ? `-${variant.suffix}` : ''}`);
  rmSync(outDir, { recursive: true, force: true });
  const result = spawnSync(process.execPath, [astroBin, 'build', '--force', '--outDir', outDir], {
    cwd: projectRoot,
    env: buildEnv(name, variant?.env ?? {}),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  });
  return {
    outDir,
    code: result.status ?? 1,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}${result.error ? String(result.error) : ''}`,
  };
}
