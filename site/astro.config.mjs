// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Served as a GitHub Pages project site: https://noobster97.github.io/my-adventure/
export default defineConfig({
  site: 'https://noobster97.github.io',
  base: '/my-adventure',
  trailingSlash: 'always',
  integrations: [sitemap()],
  vite: {
    // The rate card lives at the repository root (data/rate-card.json) so prices have one source of truth.
    server: { fs: { allow: ['..'] } },
  },
});
