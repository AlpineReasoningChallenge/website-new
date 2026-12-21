import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Static site: every page is plain HTML at build time.
export default defineConfig({
  site: 'https://archallenge.org',
  output: 'static',
  // /rmjsc and /rmjsc/ both work. Links here use the ending slash, and Cloudflare sends one to
  // the other (html_handling in wrangler.jsonc).
  trailingSlash: 'ignore',
  devToolbar: { enabled: false },
  build: {
    // The stylesheets are a few kilobytes, so they ship inside the page and save a request.
    inlineStylesheets: 'always',
  },
  vite: {
    // The 3D library is one large file. It loads on its own, only when a surface is about to be seen.
    build: { chunkSizeWarningLimit: 600 },
  },
  integrations: [sitemap()],
});
