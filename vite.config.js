import { defineConfig } from 'vite';
import { resolve, dirname } from 'node:path';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const input = { home: resolve(root, 'index.html') };
const toolsDir = resolve(root, 'tools');

for (const file of readdirSync(toolsDir)) {
  if (file.endsWith('.html')) input[file.replace(/\.html$/, '')] = resolve(toolsDir, file);
}

export default defineConfig({
  base: './',
  appType: 'mpa',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: { input },
    chunkSizeWarningLimit: 1200,
  },
  server: { port: 5173, host: true },
});
