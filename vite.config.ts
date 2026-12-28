import { copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import vercel from './vercel.json' with { type: 'json' };

const siteUrl = (
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:4173')
).replace(/\/$/, '');

/** Local servers send the same security headers as production, so problems show early. */
const headers = Object.fromEntries(
  (vercel.headers.find((rule) => rule.source === '/(.*)')?.headers ?? [])
    .filter(({ key }) => key !== 'Strict-Transport-Security')
    .map(({ key, value }) => [key, value.replace('; upgrade-insecure-requests', '')]),
);

function siteFiles(): Plugin {
  return {
    name: 'site-files',
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', siteUrl),
    generateBundle() {
      const urls = ['/', '/privacy', '/licences'].map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`).join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n` });
    },
    // Vercel serves 404.html with a real 404 status for unknown addresses.
    writeBundle: ({ dir }) => copyFileSync(`${dir}/index.html`, `${dir}/404.html`),
  };
}

export default defineConfig({
  plugins: [react(), siteFiles()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    // Loads the speech runtime's WASM from our own files instead of inlining it.
    conditions: ['onnxruntime-web-use-extern-wasm', 'module', 'browser', 'development|production'],
  },
  worker: { format: 'es' },
  build: { target: 'es2023', chunkSizeWarningLimit: 1500 },
  preview: { headers },
  test: { environment: 'jsdom', globals: true, setupFiles: './tests/setup.ts', include: ['tests/**/*.test.{ts,tsx}'], css: false },
});
