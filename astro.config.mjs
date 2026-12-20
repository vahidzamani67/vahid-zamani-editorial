
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

const siteUrl = process.env.SITE_URL || 'https://www.vzamani1988.ir';

export default defineConfig({
  integrations: [mdx()],
  output: 'static',
  site: siteUrl,
});
