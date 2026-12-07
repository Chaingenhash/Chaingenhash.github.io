// Scans tracked files, built output and commit messages for names on the private list.
// Exit codes: 0 clean (or no list: skipped, said loudly), 1 a private name or a tracked .private,
// 2 the check could not run (usage, unusable list, nothing to scan, a git error).
// Hits are reported by location only: the matched term is never printed.
import { execFileSync } from 'node:child_process';
import { closeSync, existsSync, openSync, readdirSync, readFileSync, readSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { denylistProblems, findPrivateNames, htmlTextView, parseDenylist } from './lib/private-names.mjs';

const DENYLIST = '.private/denylist.txt';
const SKIP_EXT = /\.(woff2|png|jpe?g|gif|ico|pdf)$/i;
const cwd = process.cwd();

/** Prints the reason and stops: the check could not do its job. */
function abort(message) {
  console.error(`private-name check could not run: ${message}`);
  process.exit(2);
}

/** Runs git; any failure stops the check with git's own error. */
function git(args) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 });
  } catch (error) {
    const stderr = error && typeof error === 'object' && 'stderr' in error ? String(error.stderr).trim() : '';
    abort(`git ${args.join(' ')} failed: ${stderr || String(error)}`);
  }
}

/** Text file: not a skipped extension and no NUL byte in the first 8 kB. */
function isText(path) {
  if (SKIP_EXT.test(path)) return false;
  const fd = openSync(path, 'r');
  try {
    const buf = Buffer.alloc(8192);
    const n = readSync(fd, buf, 0, 8192, 0);
    return !buf.subarray(0, n).includes(0);
  } finally {
    closeSync(fd);
  }
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(join(cwd, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) out.push(...walk(rel));
    else if (entry.isFile()) out.push(rel);
  }
  return out;
}

const args = process.argv.slice(2);
const fileMode = args[0] === '--file';
if ((fileMode && args.length < 2) || (!fileMode && args.length > 0)) {
  console.error('usage: node scripts/check-private.mjs [--file <path>...]');
  process.exit(2);
}

let hits = 0;
const fail = (message) => { hits++; console.log(message); };

/** Whether cwd is inside a git work tree; only "not a repository" counts as no, other errors stop. */
function insideWorkTree() {
  try {
    return execFileSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim() === 'true';
  } catch (error) {
    const stderr = error && typeof error === 'object' && 'stderr' in error ? String(error.stderr) : '';
    if (/not a git repository/i.test(stderr)) return false;
    abort(`git rev-parse --is-inside-work-tree failed: ${stderr.trim() || String(error)}`);
  }
}

const inRepo = fileMode ? false : insideWorkTree();
if (inRepo) {
  if (git(['ls-files', '--', '.private']).trim() !== '') fail('.private is tracked by git: remove it from the index');
  if (git(['diff', '--cached', '--name-only', '--', '.private']).trim() !== '') fail('.private has staged changes: unstage them');
}

const listPath = join(cwd, DENYLIST);
if (!existsSync(listPath)) {
  console.log(`private-name check SKIPPED: no list at ${DENYLIST} — nothing was checked`);
  process.exit(hits > 0 ? 1 : 0);
}
const source = readFileSync(listPath, 'utf8');
const problems = denylistProblems(source);
if (problems.length > 0) abort(`${DENYLIST}: ${problems.join('; ')}`);
const entries = parseDenylist(source);
if (!fileMode && !inRepo) abort('not inside a git work tree and no --file given: nothing to scan');

/** @param {string} label @param {string} text */
function scan(label, text) {
  for (const hit of findPrivateNames(text, entries)) fail(`${label}:${hit.line}:${hit.column}  private name`);
}

/** HTML is also read as rendered text, where tags and character references no longer split a name. */
/** @param {string} label @param {string} html */
function scanRendered(label, html) {
  const counts = (text) => {
    const byTerm = new Map();
    for (const { term } of findPrivateNames(text, entries)) byTerm.set(term, (byTerm.get(term) ?? 0) + 1);
    return byTerm;
  };
  const raw = counts(html);
  for (const [term, n] of counts(htmlTextView(html))) {
    for (let i = raw.get(term) ?? 0; i < n; i++) fail(`${label}  private name in rendered text`);
  }
}

/** @type {string[]} */
const skipped = [];

/** @param {string[]} paths @returns {number} files scanned as text */
function scanFiles(paths) {
  let scanned = 0;
  for (const path of [...new Set(paths)].sort()) {
    if (findPrivateNames(path, entries).length > 0) fail(`${path}:0:0  private name in the path`);
    const abs = join(cwd, path);
    if (!existsSync(abs) || !statSync(abs).isFile()) continue;
    if (!isText(abs)) {
      skipped.push(path);
      continue;
    }
    const text = readFileSync(abs, 'utf8');
    scan(path, text);
    if (/\.html?$/i.test(path)) scanRendered(path, text);
    scanned++;
  }
  return scanned;
}

const counts = [`${entries.length} entries`];
if (fileMode) {
  const files = args.slice(1);
  const missing = files.filter((f) => !existsSync(join(cwd, f)) || !statSync(join(cwd, f)).isFile());
  if (missing.length > 0) {
    for (const f of missing) console.error(`file not found: ${f}`);
    process.exit(2);
  }
  counts.push(`${scanFiles(files)} files`);
} else {
  counts.push(`${scanFiles(git(['ls-files', '-z']).split('\0').filter(Boolean))} tracked files`);
  const log = git(['log', '--format=%x01%h%n%B']);
  const commits = log.split('\x01').filter(Boolean);
  for (const chunk of commits) {
    const nl = chunk.indexOf('\n');
    scan(`${chunk.slice(0, nl)} message`, chunk.slice(nl + 1));
  }
  counts.push(`${commits.length} commits`);
  if (existsSync(join(cwd, 'dist'))) counts.push(`${scanFiles(walk('dist'))} built files`);
}
const binaries = skipped.length === 0
  ? '0 binary files skipped'
  : `${skipped.length} binary files skipped${skipped.length <= 10 ? ` (${skipped.join(', ')})` : ''}`;
counts.push(binaries);

console.log(`private-name check ${hits > 0 ? `FAILED (${hits} found)` : 'passed'}: ${counts.join(', ')}`);
process.exit(hits > 0 ? 1 : 0);
