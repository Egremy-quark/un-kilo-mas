// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // El mismo dominio que `sitio.dominio` (src/config/sitio.ts).
  site: 'https://www.unkilomas.com',
  output: 'static',
  compressHTML: true,
  build: {
    format: 'directory',
  },
});
