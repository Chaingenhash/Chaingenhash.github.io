// Moves an approved draft from .private/drafts into src/content.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { denylistProblems, findPrivateNames, parseDenylist } from './lib/private-names.mjs';

const DRAFTS = '.private/drafts';
const CONTENT = 'src/content';
const DENYLIST = '.private/denylist.txt';
// A blockquote line (nested or not) whose text starts with the word DRAFT, in any case, bare or emphasised.
const DRAFT_MARKER = /^\s*(?:>\s*)+[*_]*draft(?![\p{L}\p{N}])/iu;

/**
 * @param {string} relPath path relative to .private/drafts
 * @param {{ cwd: string, denylist: import('./lib/private-names.mjs').DenyEntry[] | null, stage?: boolean }} opts
 *   denylist must hold at least one entry: approving without the private-name check is refused.
 * @returns {{ from: string, to: string }}
 */
export function approve(relPath, { cwd, denylist, stage = true }) {
  if (denylist === null || denylist.length === 0) {
    throw new Error(`no private-name list at ${DENYLIST} (or it has no entries): approve needs it to check the draft`);
  }
  const draftsDir = resolve(cwd, DRAFTS);
  const fromAbs = resolve(draftsDir, relPath);
  const inside = relative(draftsDir, fromAbs);
  if (isAbsolute(relPath) || inside === '' || inside.startsWith('..') || isAbsolute(inside)) {
    throw new Error(`${relPath}: outside the drafts folder (${DRAFTS})`);
  }
  const rel = inside.split('\\').join('/');
  const from = `${DRAFTS}/${rel}`;
  const to = `${CONTENT}/${rel}`;
  const toAbs = resolve(cwd, to);

  if (!existsSync(fromAbs)) throw new Error(`${from}: draft not found`);
  if (existsSync(toAbs)) throw new Error(`${to}: already approved (destination exists)`);

  const text = readFileSync(fromAbs, 'utf8');
  const marker = text.split(/\r?\n/).findIndex((l) => DRAFT_MARKER.test(l));
  if (marker !== -1) throw new Error(`${from}: draft marker still present at line ${marker + 1}`);

  const [hit] = findPrivateNames(text, denylist);
  if (hit) throw new Error(`${from}: private name at line ${hit.line}, column ${hit.column}`);

  mkdirSync(dirname(toAbs), { recursive: true });
  renameSync(fromAbs, toAbs);
  if (stage) execFileSync('git', ['add', '--', to], { cwd });
  return { from, to };
}

function main() {
  const args = process.argv.slice(2);
  if (args.length !== 1 || args[0].startsWith('-')) {
    console.error('usage: pnpm approve <path relative to .private/drafts>   e.g. cases/alpha.md');
    process.exit(2);
  }
  const cwd = process.cwd();
  try {
    const listPath = join(cwd, DENYLIST);
    let denylist = null;
    if (existsSync(listPath)) {
      const source = readFileSync(listPath, 'utf8');
      const problems = denylistProblems(source);
      if (problems.length > 0) throw new Error(`${DENYLIST}: ${problems.join('; ')}`);
      denylist = parseDenylist(source);
    }
    const { from, to } = approve(args[0], { cwd, denylist });
    console.log(`approved: ${from} -> ${to}`);
    console.log('Review the change, then commit it.');
  } catch (error) {
    console.error(`approve failed: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
