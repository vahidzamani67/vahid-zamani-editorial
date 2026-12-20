
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

const siteUrl = process.env.SITE_URL || 'https://vz-byg.pages.dev';

export default defineConfig({
  integrations: [mdx()],
  output: 'static',
  site: siteUrl,
});
