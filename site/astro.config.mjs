import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
  site: 'https://satusehat-mcp.ignitrondev.space',
  output: 'static',
  build: {
    assets: '_astro',
  },
});
