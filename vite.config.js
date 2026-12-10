import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const PLACEHOLDER = 'https://your-domain.vercel.app';

// Swaps the placeholder domain for VITE_SITE_URL (or Vercel's production URL) in
// index.html, robots.txt and sitemap.xml at build time, so canonical/OG tags are correct.
function siteUrl(env) {
  const url = (env.VITE_SITE_URL && !env.VITE_SITE_URL.includes('your-domain') && env.VITE_SITE_URL)
    || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
    // Netlify sets URL to the site's main address in production builds.
    || (process.env.CONTEXT === 'production' && process.env.URL);
  return {
    name: 'dnw-site-url',
    transformIndexHtml: (html) => (url ? html.split(PLACEHOLDER).join(url.replace(/\/$/, '')) : html),
    closeBundle() {
      if (!url) return;
      ['robots.txt', 'sitemap.xml'].forEach((f) => {
        const p = path.resolve('dist', f);
        if (fs.existsSync(p)) fs.writeFileSync(p, fs.readFileSync(p, 'utf8').split(PLACEHOLDER).join(url.replace(/\/$/, '')));
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), siteUrl(env)],
    build: { target: 'es2019', cssCodeSplit: false, sourcemap: false },
  };
});
