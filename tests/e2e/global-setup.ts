import { buildFixtureSync } from '../build/build-fixture';
import { siteDir } from './site';

/** Builds the content-all fixture, unless SITE_DIR points at an existing build to test as it is. */
export default function setup(): void {
  if (process.env.SITE_DIR) return;
  const build = buildFixtureSync('content-all');
  if (build.code !== 0) throw new Error(`Fixture build for ${siteDir} failed (exit ${build.code}):\n${build.output}`);
}
