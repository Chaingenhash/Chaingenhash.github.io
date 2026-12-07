// Installs the pre-push hook that runs the private-name check. Never fails an install.
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const BODY = '#!/bin/sh\nexec pnpm check:private\n';

function install() {
  const git = (args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  if (git(['rev-parse', '--is-inside-work-tree']) !== 'true') return;
  // A worktree or submodule has a .git file, not a directory: leave those alone.
  if (!statSync(resolve('.git')).isDirectory()) return;
  const hooks = resolve(git(['rev-parse', '--git-path', 'hooks']));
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
