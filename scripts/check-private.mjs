// Scans tracked files, built output and git history (messages and added lines of every commit
// reachable from any local ref) for names on the private list.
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

/**
 * Every commit reachable from any local ref: its message, and the lines it added to text files
 * (one pass of `git log --all -p`). A hit is reported as "<short sha> <path>" or
 * "<short sha> message". Returns the number of commits scanned.
 */
function scanHistory() {
  // Pinned options, so personal git config cannot change what is shown or how it is laid out.
  const log = git([
    '-c', 'core.quotePath=false', '-c', 'log.showRoot=true', 'log', '--all', '-p', '--no-renames', '--no-color',
    '--no-ext-diff', '--no-textconv', '--no-show-signature', '--src-prefix=a/', '--dst-prefix=b/',
    '--format=%x01%h%n%B%x02',
  ]);
  let commits = 0;
  let historyHits = 0;
  const report = (message) => { historyHits++; fail(message); };
  for (const record of log.split('\x01').filter(Boolean)) {
    commits++;
    const end = record.indexOf('\x02');
    const nl = record.indexOf('\n');
    const sha = record.slice(0, nl);
    if (findPrivateNames(record.slice(nl + 1, end), entries).length > 0) report(`${sha} message  private name`);
    /** @type {Map<string, string[]>} */
    const added = new Map();
    let path = null;
    let inHunk = false;
    for (const line of record.slice(end + 1).split('\n')) {
      if (line.startsWith('diff --git ')) {
        // "diff --git a/<path> b/<path>": with renames off both halves are the same path.
        // This names files that have no "+++" line, such as an empty file.
        const rest = line.slice('diff --git a/'.length);
        path = rest.slice(0, (rest.length - 3) / 2);
        if (!added.has(path)) added.set(path, []);
        inHunk = false;
      } else if (!inHunk && line.startsWith('+++ ')) {
        const target = line.slice(4);
        path = target === '/dev/null' ? null : target.replace(/^b\//, '');
        if (path !== null && !added.has(path)) added.set(path, []);
      } else if (line.startsWith('@@')) {
        inHunk = true;
      } else if (inHunk && path !== null && line.startsWith('+')) {
        added.set(path, [...(added.get(path) ?? []), line.slice(1)]);
      }
    }
    for (const [file, lines] of added) {
      if (findPrivateNames(file, entries).length > 0 || findPrivateNames(lines.join('\n'), entries).length > 0) {
        report(`${sha} ${file}  private name in a line this commit added`);
      }
    }
  }
  if (historyHits > 0) {
    console.log('A private name is in git history: history must be rewritten before anything is pushed.');
  }
  return commits;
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
  counts.push(`${scanHistory()} commits`);
  if (existsSync(join(cwd, 'dist'))) counts.push(`${scanFiles(walk('dist'))} built files`);
}
const binaries = skipped.length === 0
  ? '0 binary files skipped'
  : `${skipped.length} binary files skipped${skipped.length <= 10 ? ` (${skipped.join(', ')})` : ''}`;
counts.push(binaries);

console.log(`private-name check ${hits > 0 ? `FAILED (${hits} found)` : 'passed'}: ${counts.join(', ')}`);
process.exit(hits > 0 ? 1 : 0);
