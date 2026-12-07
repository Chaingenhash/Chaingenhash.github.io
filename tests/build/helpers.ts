import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse, type HTMLElement } from 'node-html-parser';

export const projectRoot = join(import.meta.dirname, '..', '..');
export const fixturesDir = join(projectRoot, 'tests', 'fixtures');
/** Written by global-setup.ts: one { outDir, code, output } per fixture directory. */
export const buildRecordPath = join(projectRoot, '.tmp', 'fixture-builds.json');

export interface FixtureBuild {
  outDir: string;
  code: number;
  output: string;
}

let record: Promise<Record<string, FixtureBuild>> | undefined;

/**
 * The result of `astro build --outDir .tmp/dist-<name>` with `CONTENT_ROOT=tests/fixtures/<name>`.
 * The builds themselves run once per test run, in global-setup.ts; this reads their record.
 */
export async function buildFixture(name: string): Promise<FixtureBuild> {
  record ??= readFile(buildRecordPath, 'utf8').then((text) => JSON.parse(text) as Record<string, FixtureBuild>);
  const builds = await record;
  const build = builds[name];
  if (!build) {
    throw new Error(
      `Unknown fixture "${name}": expected a directory tests/fixtures/${name}. Built fixtures: ${Object.keys(builds).join(', ')}.`,
    );
  }
  return build;
}

/** The parsed index.html of a fixture build that must have succeeded. */
export async function home(name: string): Promise<HTMLElement> {
  const { outDir, code, output } = await buildFixture(name);
  if (code !== 0) throw new Error(`Fixture "${name}" failed to build (exit ${code}):\n${output}`);
  return parse(await readFile(join(outDir, 'index.html'), 'utf8'));
}
