import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { SEAL_GLYPHS } from './data/seal-glyphs';
import { contentPatterns, resolveRoots, slugOf, type CollectionName } from './lib/content-paths';

const roots = resolveRoots(process.env);

const loaderFor = (name: CollectionName) =>
  glob({ base: '.', pattern: contentPatterns(name, roots), generateId: ({ entry }) => slugOf(entry) });

const mark = z.enum(['open', 'filled']);

const cases = defineCollection({
  loader: loaderFor('cases'),
  schema: z
    .object({
      order: z.number().int().min(1).max(5),
      name: z.string(),
      title: z.string(),
      seal: z.object({ glyph: z.enum(SEAL_GLYPHS), caption: z.string() }).strict(),
      stack: z.array(z.string()).min(1),
      metric: z.string().optional(),
      repo: z.url().optional(),
      short: z
        .object({
          problem: z.string().min(1),
          calls: z.string().min(1),
          wrong: z.string().min(1),
          change: z.string().min(1),
        })
        .strict(),
    })
    .strict(),
});

const career = defineCollection({
  loader: loaderFor('career'),
  schema: z
    .object({
      employer: z.string(),
      role: z.string(),
      start: z.string(),
      end: z.string(),
      order: z.number().int(),
      mark,
      links: z.array(z.object({ label: z.string(), href: z.string() }).strict()).optional(),
    })
    .strict(),
});

const step = z.object({ title: z.string(), text: z.string() }).strict();
const era = z.object({ years: z.string(), label: z.string(), mark }).strict();

const hero = defineCollection({
  loader: loaderFor('hero'),
  schema: z
    .object({
      name: z.string(),
      label: z.string(),
      eras: z.tuple([era, era]),
    })
    .strict(),
});

const processCollection = defineCollection({
  loader: loaderFor('process'),
  schema: z
    .object({
      intro: z.string(),
      steps: z.tuple([step, step, step, step]),
      mine: z.array(z.string()).min(1),
    })
    .strict(),
});

// The one framing sentence under the Cases heading. Optional: without it the heading stands alone.
const casesIntro = defineCollection({
  loader: loaderFor('casesIntro'),
  schema: z.object({ intro: z.string().min(1) }).strict(),
});

export const collections = { cases, career, hero, process: processCollection, casesIntro };
