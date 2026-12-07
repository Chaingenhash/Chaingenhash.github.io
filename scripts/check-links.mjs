// Checks a built site directory: every site-relative href/src resolves to a file, every fragment
// exists as an id, and no resource-loading element points at another origin.
// Usage: node scripts/check-links.mjs <dir>   (exit 1 on a problem, 2 when the directory is unusable)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'node-html-parser';

/** Elements that make the browser fetch what their URL attributes point at. */
const RESOURCE_TAGS = new Set(['img', 'source', 'script', 'iframe', 'video', 'audio', 'embed', 'object', 'link']);
const RESOURCE_ATTRS = ['src', 'srcset', 'poster', 'href', 'data'];

/** @param {string} dir @returns {string[]} */
function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? htmlFiles(join(dir, e.name)) : e.name.endsWith('.html') ? [join(dir, e.name)] : [],
  );
}

/** Maps a site-relative URL path to the file that serves it, or undefined when nothing does. */
function resolveFile(outDir, path) {
  const target = join(outDir, decodeURIComponent(path));
  if (existsSync(target) && statSync(target).isFile()) return target;
  const index = join(target, 'index.html');
  return existsSync(index) ? index : undefined;
}

/** A URL that is fetched over the network from somewhere other than the page's own origin. */
const isForeign = (url) => /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(url.trim()) && !/^data:/i.test(url.trim());

/** @param {string} value */
const srcsetUrls = (value) => value.split(',').map((c) => c.trim().split(/\s+/)[0]).filter(Boolean);

/**
 * @param {string} outDir a built site
 * @returns {{ checked: number, problems: string[] }}
 */
export function checkLinks(outDir) {
  /** @type {Map<string, Set<string>>} */
  const ids = new Map();
  const idsOf = (file) => {
    let set = ids.get(file);
    if (!set) {
      set = new Set(parse(readFileSync(file, 'utf8')).querySelectorAll('[id]').map((el) => el.getAttribute('id')));
      ids.set(file, set);
    }
    return set;
  };
  /** @type {string[]} */
  const problems = [];
  let checked = 0;
  for (const file of htmlFiles(outDir).sort()) {
    const rel = relative(outDir, file);
    const pagePath = '/' + rel.replace(/(^|\/)index\.html$/, '$1');
    const root = parse(readFileSync(file, 'utf8'));

    for (const el of root.querySelectorAll('*')) {
      const tag = el.tagName?.toLowerCase();
      if (!tag || !RESOURCE_TAGS.has(tag)) continue;
      if (tag === 'link' && (el.getAttribute('rel') ?? '').toLowerCase().split(/\s+/).includes('canonical')) continue;
      for (const attr of RESOURCE_ATTRS) {
        const value = el.getAttribute(attr);
        if (value === undefined) continue;
        for (const url of attr === 'srcset' ? srcsetUrls(value) : [value]) {
          checked++;
          if (isForeign(url)) problems.push(`${rel}: <${tag} ${attr}> loads ${url} from another origin`);
        }
      }
    }

    for (const el of root.querySelectorAll('[href],[src]')) {
      const url = el.getAttribute('href') ?? el.getAttribute('src');
      if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//')) continue;
      const resolved = new URL(url, `http://site.test${pagePath}`);
      const targetFile = resolved.pathname === pagePath ? file : resolveFile(outDir, resolved.pathname);
      checked++;
      if (!targetFile) {
        problems.push(`${rel}: ${url} does not resolve to a file`);
        continue;
      }
      const fragment = decodeURIComponent(resolved.hash.slice(1));
      if (fragment && targetFile.endsWith('.html') && !idsOf(targetFile).has(fragment)) {
        problems.push(`${rel}: ${url} has no element with id "${fragment}"`);
      }
    }
  }
  return { checked, problems };
}

function main() {
  const [dir, ...extra] = process.argv.slice(2);
  if (!dir || extra.length > 0) {
    console.error('usage: node scripts/check-links.mjs <built site directory>');
    process.exit(2);
  }
  const outDir = resolve(dir);
  if (!existsSync(join(outDir, 'index.html'))) {
    console.error(`${dir}: no index.html there. Build the site first (pnpm build writes dist/).`);
    process.exit(2);
  }
  const { checked, problems } = checkLinks(outDir);
  for (const p of problems) console.log(p);
  console.log(`link check ${problems.length > 0 ? `FAILED (${problems.length} problems)` : 'passed'}: ${checked} references in ${dir}`);
  process.exit(problems.length > 0 || checked === 0 ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
