// Scans tracked files, built output and commit messages for names on the private list.
import { execFileSync } from 'node:child_process';
import { closeSync, existsSync, openSync, readdirSync, readFileSync, readSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { findPrivateNames, parseDenylist } from './lib/private-names.mjs';

const DENYLIST = '.private/denylist.txt';
const SKIP_EXT = /\.(woff2|png|jpe?g|gif|ico|pdf)$/i;
const cwd = process.cwd();

/** @param {string[]} args */
const git = (args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 });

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

let failed = false;
const fail = (message) => { failed = true; console.log(message); };

let inRepo = false;
if (!fileMode) {
  try { inRepo = git(['rev-parse', '--is-inside-work-tree']).trim() === 'true'; } catch { inRepo = false; }
  if (inRepo) {
    if (git(['ls-files', '--', '.private']).trim() !== '') fail('.private is tracked by git: remove it from the index');
    if (git(['diff', '--cached', '--name-only', '--', '.private']).trim() !== '') fail('.private has staged changes: unstage them');
  }
}

const listPath = join(cwd, DENYLIST);
if (!existsSync(listPath)) {
  console.log('private-name check skipped: .private/denylist.txt not found');
  process.exit(failed ? 1 : 0);
}
const entries = parseDenylist(readFileSync(listPath, 'utf8'));

/** @param {string} label @param {string} text */
function scan(label, text) {
  for (const hit of findPrivateNames(text, entries)) fail(`${label}:${hit.line}:${hit.column}  ${hit.term}`);
}

/** @param {string[]} paths */
function scanFiles(paths) {
  for (const path of [...new Set(paths)].sort()) {
    for (const hit of findPrivateNames(path, entries)) fail(`${path}:0:0  ${hit.term}`);
    if (!existsSync(join(cwd, path)) || !statSync(join(cwd, path)).isFile() || !isText(join(cwd, path))) continue;
    scan(path, readFileSync(join(cwd, path), 'utf8'));
  }
}

if (fileMode) {
  const files = args.slice(1);
  const missing = files.filter((f) => !existsSync(join(cwd, f)) || !statSync(join(cwd, f)).isFile());
  if (missing.length > 0) {
    for (const f of missing) console.error(`file not found: ${f}`);
    process.exit(2);
  }
  scanFiles(files);
} else if (inRepo) {
  scanFiles(git(['ls-files', '-z']).split('\0').filter(Boolean));
  if (existsSync(join(cwd, 'dist'))) scanFiles(walk('dist'));
  let log = '';
  try { log = git(['log', '--format=%x01%h%n%B']); } catch { log = ''; }
  for (const chunk of log.split('\x01').filter(Boolean)) {
    const nl = chunk.indexOf('\n');
    scan(`commit ${chunk.slice(0, nl)}`, chunk.slice(nl + 1));
  }
}

process.exit(failed ? 1 : 0);
