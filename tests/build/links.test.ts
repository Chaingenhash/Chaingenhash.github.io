import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { parse } from 'node-html-parser';
import { describe, expect, it } from 'vitest';
import { buildFixture } from './helpers';

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? htmlFiles(join(dir, e.name)) : e.name.endsWith('.html') ? [join(dir, e.name)] : [],
  );
}

/** Maps a site-relative URL path to the file that serves it, or undefined when nothing does. */
function resolveFile(outDir: string, path: string): string | undefined {
  const target = join(outDir, decodeURIComponent(path));
  if (existsSync(target) && statSync(target).isFile()) return target;
  const index = join(target, 'index.html');
  return existsSync(index) ? index : undefined;
}

describe('links in the content-all build', () => {
  it('every site-relative href and src resolves, and every fragment exists as an id', async () => {
    const { outDir, code, output } = await buildFixture('content-all');
    expect(code, output).toBe(0);
    const ids = new Map<string, Set<string>>();
    const idsOf = (file: string) => {
      let set = ids.get(file);
      if (!set) {
        set = new Set(parse(readFileSync(file, 'utf8')).querySelectorAll('[id]').map((el) => el.getAttribute('id')!));
        ids.set(file, set);
      }
      return set;
    };
    const problems: string[] = [];
    let checked = 0;
    for (const file of htmlFiles(outDir)) {
      const pagePath = '/' + relative(outDir, file).replace(/(^|\/)index\.html$/, '$1');
      const root = parse(readFileSync(file, 'utf8'));
      for (const el of root.querySelectorAll('[href],[src]')) {
        const url = el.getAttribute('href') ?? el.getAttribute('src')!;
        if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//')) continue;
        const resolved = new URL(url, `http://site.test${pagePath}`);
        const targetFile = resolved.pathname === pagePath ? file : resolveFile(outDir, resolved.pathname);
        checked++;
        if (!targetFile) {
          problems.push(`${relative(outDir, file)}: ${url} does not resolve to a file`);
          continue;
        }
        const fragment = decodeURIComponent(resolved.hash.slice(1));
        if (fragment && targetFile.endsWith('.html') && !idsOf(targetFile).has(fragment)) {
          problems.push(`${relative(outDir, file)}: ${url} has no element with id "${fragment}"`);
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  });
});
