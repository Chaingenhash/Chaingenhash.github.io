import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { parse } from 'yaml';

const dir = join(import.meta.dirname, '..', '..', '.github', 'workflows');
const read = (name: string) => readFileSync(join(dir, name), 'utf8');
type Workflow = Record<string, any>;
const load = (name: string): Workflow => parse(read(name));

const GATE = "github.event_name == 'workflow_dispatch' || vars.SITE_LIVE == 'true'";

describe('deploy workflow', () => {
  const text = read('deploy.yml');
  const wf = load('deploy.yml');
  const jobs = wf.jobs as Record<string, Workflow>;

  test('parses as YAML, with the jobs check, build and deploy', () => {
    expect(Object.keys(jobs)).toEqual(['check', 'build', 'deploy']);
  });

  test('runs on dispatch and on push to main', () => {
    expect(wf.on).toHaveProperty('workflow_dispatch');
    expect(wf.on.push.branches).toEqual(['main']);
  });

  test('the gate expression appears exactly once, on check, and nowhere else is an if:', () => {
    expect(text.split(GATE).length - 1).toBe(1);
    expect(jobs.check.if).toBe(GATE);
    expect(jobs.build.if).toBeUndefined();
    expect(jobs.deploy.if).toBeUndefined();
  });

  test('check verifies the real site before anything is built for Pages', () => {
    const runs = (jobs.check.steps as Workflow[]).map((s) => s.run).filter(Boolean);
    expect(runs).toEqual([
      'pnpm install --frozen-lockfile',
      'pnpm exec playwright install --with-deps chromium',
      'pnpm verify:site',
    ]);
    const node = (jobs.check.steps as Workflow[]).find((s) => String(s.uses).startsWith('actions/setup-node@'));
    expect(node?.with).toEqual({ 'node-version': 24, cache: 'pnpm' });
    expect((jobs.check.steps as Workflow[]).some((s) => String(s.uses).startsWith('pnpm/action-setup@'))).toBe(true);
    expect((jobs.check.steps as Workflow[])[0].uses).toMatch(/^actions\/checkout@/);
  });

  test('build needs check, deploy needs build', () => {
    expect(jobs.build.needs).toBe('check');
    expect(jobs.deploy.needs).toBe('build');
  });

  test('build leaves the pnpm version to package.json: naming the manager makes the action ask for "latest" as well', () => {
    const pkg = JSON.parse(readFileSync(join(dir, '..', '..', 'package.json'), 'utf8'));
    expect(pkg.packageManager).toMatch(/^pnpm@\d/);
    const astro = (jobs.build.steps as Workflow[]).find((s) => String(s.uses).startsWith('withastro/action@'));
    expect(astro?.with).toEqual({ 'node-version': 24 });
  });

  test('permissions: contents read at the top, pages and id-token write only on deploy', () => {
    expect(wf.permissions).toEqual({ contents: 'read' });
    expect(jobs.deploy.permissions).toEqual({ pages: 'write', 'id-token': 'write' });
    expect(jobs.check.permissions).toBeUndefined();
    expect(jobs.build.permissions).toBeUndefined();
    expect(text.match(/pages: write/g)).toHaveLength(1);
    expect(text.match(/id-token: write/g)).toHaveLength(1);
  });

  test('one deployment at a time, never cancelled, into the github-pages environment', () => {
    expect(wf.concurrency).toEqual({ group: 'pages', 'cancel-in-progress': false });
    expect(jobs.deploy.environment.name).toBe('github-pages');
  });
});

describe('ci workflow', () => {
  test('installs from the frozen lockfile and runs pnpm verify with read-only contents', () => {
    const wf = load('ci.yml');
    const runs = (wf.jobs.verify.steps as Workflow[]).map((s) => s.run).filter(Boolean);
    expect(runs).toContain('pnpm install --frozen-lockfile');
    expect(runs).toContain('pnpm verify');
    expect(wf.permissions).toEqual({ contents: 'read' });
  });
});

test('every workflow parses and none uses pull_request_target', () => {
  const files = readdirSync(dir).filter((f) => /\.ya?ml$/.test(f));
  expect(files.length).toBeGreaterThan(0);
  for (const f of files) {
    expect(() => load(f), f).not.toThrow();
    expect(read(f), f).not.toContain('pull_request_target');
  }
});
