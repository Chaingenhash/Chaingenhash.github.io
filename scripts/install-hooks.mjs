// Installs the pre-push hook that runs the private-name check. Never fails an install.
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';

const BODY = '#!/bin/sh\nexec pnpm check:private\n';

function install() {
  const cwd = process.cwd();
  const git = (args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  if (git(['rev-parse', '--is-inside-work-tree']) !== 'true') return;
  // git reports the (possibly shared) hooks directory, relative to cwd when it is relative.
  const hooks = resolve(cwd, git(['rev-parse', '--git-path', 'hooks']));
  // A core.hooksPath outside this repository's git directory is shared with other repositories: never write there.
  const gitDir = resolve(cwd, git(['rev-parse', '--git-common-dir']));
  const inside = relative(gitDir, hooks);
  if (inside.startsWith('..') || isAbsolute(inside)) {
    console.warn(`pre-push hook not installed: hooks directory ${hooks} is outside this repository (core.hooksPath); run pnpm check:private before pushing`);
    return;
  }
  const target = join(hooks, 'pre-push');
  if (existsSync(target)) {
    if (readFileSync(target, 'utf8') !== BODY) console.warn('pre-push hook already exists and differs: left unchanged');
    return;
  }
  mkdirSync(hooks, { recursive: true });
  writeFileSync(target, BODY);
  chmodSync(target, 0o755);
}

try {
  install();
} catch {
  // Not a repository, git missing, or an unwritable .git: never fail `pnpm install`.
}
