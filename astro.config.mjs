import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { guardDrafts } from './integrations/guard-drafts.mjs';

export default defineConfig({
  site: 'https://chaingenhash.github.io',
  output: 'static',
  integrations: [guardDrafts()],
  markdown: {
    // Highlighters write their own colours inline; the site keeps to its three.
    syntaxHighlight: false,
    // Case headings must render exactly as written ("What I'd change", not a curled apostrophe).
    processor: satteri({ features: { smartPunctuation: false } }),
  },
});
