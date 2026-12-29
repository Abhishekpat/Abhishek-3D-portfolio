import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { generate } from './site/pages.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const input = generate(root);

export default defineConfig({
  root,
  appType: 'mpa',
  build: { target: 'es2022', chunkSizeWarningLimit: 700, rollupOptions: { input } },
});
