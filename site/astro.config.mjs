// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Served as a GitHub Pages project site: https://noobster97.github.io/my-adventure/
// PREVIEW=1 builds a copy for a private preview host that serves plain files by relative path
// (scripts/make-preview.mjs then rewrites every link to be relative).
const preview = !!process.env.PREVIEW;
export default defineConfig({
  site: 'https://noobster97.github.io',
  base: preview ? '/' : '/my-adventure',
  trailingSlash: preview ? 'ignore' : 'always',
  outDir: preview ? './dist-preview' : './dist',
  build: preview ? { format: 'file', assets: 'assets' } : {},
  // Old addresses are only redirects now; the sitemap lists the real pages.
  integrations: [sitemap({ filter: (p) => !/\/(core|services|path|contact|work|lab(\/payment)?)\/$/.test(p) })],
  vite: {
    optimizeDeps: { exclude: ['@electric-sql/pglite'] }, // it finds its own .wasm next to itself
    // The 3D scene is a lazy chunk (≈147 KB gzipped), loaded only on capable devices after first paint.
    build: { chunkSizeWarningLimit: 900 },
    // The rate card lives at the repository root (data/rate-card.json) so prices have one source of truth.
    server: { fs: { allow: ['..'] } },
  },
});
