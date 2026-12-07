import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildRecordPath, fixturesDir, projectRoot, type FixtureBuild } from './helpers';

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
 * Builds every tests/fixtures/content-* directory strictly one after another, then records each
 * result for buildFixture() to read. The builds share Astro's data store; the glob loader already
 * drops entries whose files are gone, and `--force` makes each fixture build start from an empty
 * content layer, so it does not print "multiple entries with the same slug" warnings when the same
 * id arrives from a different fixture path.
 * Builds that fail are recorded with their exit code; their output never reaches the console.
 */
export default function setup(): void {
  const names = readdirSync(fixturesDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name.startsWith('content-'))
    .map((e) => e.name)
    .sort();
  const record: Record<string, FixtureBuild> = {};
  for (const name of names) {
    const outDir = join(projectRoot, '.tmp', `dist-${name}`);
    rmSync(outDir, { recursive: true, force: true });
    const result = spawnSync(process.execPath, [astroBin, 'build', '--force', '--outDir', outDir], {
      cwd: projectRoot,
      env: buildEnv(name),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 64 * 1024 * 1024,
    });
    record[name] = {
      outDir,
      code: result.status ?? 1,
      output: `${result.stdout ?? ''}${result.stderr ?? ''}${result.error ? String(result.error) : ''}`,
    };
  }
  mkdirSync(join(projectRoot, '.tmp'), { recursive: true });
  writeFileSync(buildRecordPath, JSON.stringify(record, null, 2));
}
