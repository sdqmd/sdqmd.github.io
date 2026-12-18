import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Change `site` here when moving to a custom domain.
export default defineConfig({
  site: 'https://sdqmd.github.io',
  integrations: [sitemap()],
  markdown: {
    shikiConfig: { theme: 'vitesse-dark' },
  },
});
