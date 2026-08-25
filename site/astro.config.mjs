import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://satusehat-mcp.ignitrondev.space',
  output: 'static',
  build: {
    assets: '_astro',
  },
});
