import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { projectRoot, type FixtureBuild } from './helpers';

const astroBin = join(projectRoot, 'node_modules', 'astro', 'bin', 'astro.mjs');

// The build must see a plain production environment: no drafts, and none of the test runner's variables.
function buildEnv(name: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, CONTENT_ROOT: `tests/fixtures/${name}` };
  for (const key of Object.keys(env)) {
    if (key === 'PREVIEW_DRAFTS' || key === 'NODE_ENV' || key === 'TEST' || key.startsWith('VITEST')) delete env[key];
  }
  return env;
}

/**
 * The single definition of how a fixture is built: `astro build --force --outDir .tmp/dist-<name>`
 * with `CONTENT_ROOT=tests/fixtures/<name>`. Used by the Vitest and the Playwright global setups.
 * A failed build is returned with its exit code; its output is never printed here.
 */
export function buildFixtureSync(name: string): FixtureBuild {
  const outDir = join(projectRoot, '.tmp', `dist-${name}`);
  rmSync(outDir, { recursive: true, force: true });
  const result = spawnSync(process.execPath, [astroBin, 'build', '--force', '--outDir', outDir], {
    cwd: projectRoot,
    env: buildEnv(name),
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
