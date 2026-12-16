import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { cspPlugin } from './tools/csp.js';

// Relative base so the same build works from a domain root (Vercel)
// and from a repo subpath (GitHub Pages: /loot-predictor/).
export default defineConfig({
  base: './',
  plugins: [tailwindcss(), cspPlugin()],
});
