import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// Production only: the dev server needs inline scripts and websockets for HMR.
// GitHub Pages can't send headers, so the policy ships as a meta tag.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

function contentSecurityPolicy() {
  return {
    name: 'content-security-policy',
    apply: 'build',
    // Right after the charset, before any icon, stylesheet or script it governs.
    transformIndexHtml(html) {
      const charset = '<meta charset="utf-8" />';
      if (!html.includes(charset)) throw new Error('index.html lost the charset meta the CSP is placed after');
      return html.replace(charset, `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
    },
  };
}

// Fills the precache list into the copied public/sw.js. Other font subsets
// and item art are cached at runtime, when the page first needs them.
const PUBLIC_PRECACHE = ['manifest.webmanifest', 'icons/favicon-32.png', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'];

function precacheServiceWorker() {
  return {
    name: 'precache-service-worker',
    apply: 'build',
    writeBundle({ dir }, bundle) {
      const built = Object.keys(bundle).filter((file) => file !== 'index.html' && (!file.endsWith('.woff2') || file.includes('-latin-wght-')));
      const files = ['index.html', ...built, ...PUBLIC_PRECACHE];
      const hash = createHash('sha256');
      for (const file of files) hash.update(readFileSync(join(dir, file)));
      const sw = join(dir, 'sw.js');
      const placeholder = '= __PRECACHE__;';
      const source = readFileSync(sw, 'utf8');
      if (!source.includes(placeholder)) throw new Error('public/sw.js lost its __PRECACHE__ placeholder');
      // './' is the page itself; the service worker serves it for navigations.
      const precache = { version: hash.digest('hex').slice(0, 12), files: ['./', ...built, ...PUBLIC_PRECACHE] };
      writeFileSync(sw, source.replace(placeholder, `= ${JSON.stringify(precache)};`));
    },
  };
}

// Relative base so the same build works from a domain root (Vercel)
// and from a repo subpath (GitHub Pages: /loot-predictor/).
export default defineConfig({
  base: './',
  plugins: [tailwindcss(), contentSecurityPolicy(), precacheServiceWorker()],
});
