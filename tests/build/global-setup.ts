import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildFixtureSync } from './build-fixture';
import { buildRecordPath, fixturesDir, projectRoot, type FixtureBuild } from './helpers';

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
    record[name] = buildFixtureSync(name);
  }
  // The launch guard must not depend on NODE_ENV: a development NODE_ENV still fails the build.
  record['content-no-hero@node-env-development'] = buildFixtureSync('content-no-hero', {
    suffix: 'node-env-development',
    env: { NODE_ENV: 'development' },
  });
  mkdirSync(join(projectRoot, '.tmp'), { recursive: true });
  writeFileSync(buildRecordPath, JSON.stringify(record, null, 2));
}
