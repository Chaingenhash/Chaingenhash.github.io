import { readdirSync } from 'node:fs';
import { posix } from 'node:path';
import {
  COLLECTION_GLOBS,
  contentPatterns,
  findDuplicateSlugs,
  resolveRoots,
} from '../src/lib/content-paths.ts';

// Lists files for a pattern that is either one file or "<dir>/*.<ext>".
function listMatches(pattern, cwd) {
  const dir = posix.dirname(pattern);
  const base = posix.basename(pattern);
  let names;
  try {
    names = readdirSync(posix.join(cwd.split('\\').join('/'), dir));
  } catch {
    return [];
  }
  const matches = base.startsWith('*')
    ? names.filter((n) => n.endsWith(base.slice(1)))
    : names.filter((n) => n === base);
  return matches.sort().map((n) => posix.join(dir, n));
}

export function guardDrafts({ env = process.env, cwd = process.cwd() } = {}) {
  return {
    name: 'guard-drafts',
    hooks: {
      'astro:config:setup': ({ command, updateConfig }) => {
        // Tells the content loader which Astro command is running, so the launch guard in
        // src/lib/load.ts keys on `astro build` itself rather than on NODE_ENV.
        updateConfig({ vite: { define: { 'import.meta.env.ASTRO_COMMAND': JSON.stringify(command) } } });
        if (command === 'build' && env.PREVIEW_DRAFTS) {
          throw new Error('PREVIEW_DRAFTS is set: refusing to build. Drafts must never reach a production build.');
        }
        const roots = resolveRoots(env);
        if (command !== 'dev' || roots.draftsRoot === null) return;
        for (const name of Object.keys(COLLECTION_GLOBS)) {
          const files = contentPatterns(name, roots).flatMap((pattern) => listMatches(pattern, cwd));
          for (const { slug, paths } of findDuplicateSlugs(files)) {
            throw new Error(
              `Draft and approved copy both exist for "${slug}": ${paths.join(', ')}. Approve or delete the draft.`,
            );
          }
        }
      },
    },
  };
}
