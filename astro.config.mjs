import { defineConfig } from 'astro/config';
import { guardDrafts } from './integrations/guard-drafts.mjs';

export default defineConfig({
  site: 'https://chaingenhash.github.io',
  output: 'static',
  integrations: [guardDrafts()],
});
