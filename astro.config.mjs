import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

export default defineConfig({
  site: 'https://games.tysonbarnes.co.uk',
  output: 'static',
  integrations: [svelte()],
  build: { inlineStylesheets: 'auto' },
  vite: { build: { sourcemap: false, target: 'es2022' } }
});
