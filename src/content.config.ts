import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/posts',
    // Keep the shared locale-neutral frontmatter slug while assigning each
    // language file a unique collection ID from its filename.
    generateId: ({ entry }) => entry.replace(/\.mdx?$/, '')
  }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    lang: z.enum(['fa', 'en']),
    category: z.string(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    coverImage: z.string().optional(),
    author: z.string().default('Vahid Zamani'),
    slug: z.string().optional(),
    adminManaged: z.boolean().default(false)
  })
});

export const collections = { posts };
