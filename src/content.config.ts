import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    // Optional 1200×630 picture for link previews (path relative to the post).
    image: image().optional(),
    imageAlt: z.string().optional(),
    // Part of a series, e.g. { id: search, part: 2 } (series are listed in src/lib/series.ts).
    series: z.object({ id: z.string(), part: z.number().int().positive() }).optional(),
    // Drafts are visible in `npm run dev` but left out of the built site.
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
