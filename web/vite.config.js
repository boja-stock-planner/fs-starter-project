import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'mock-worker',
    configureServer(server) {
      server.middlewares.use('/mockServiceWorker.js', (req, res) => {
        res.setHeader('Content-Type', 'application/javascript');
        res.end(readFileSync(new URL('./dev/mockServiceWorker.js', import.meta.url)));
      });
    },
  }],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { proxy: { '/api': process.env.VITE_API_PROXY || 'http://localhost:3000' } },
  test: { environment: 'jsdom', setupFiles: ['./src/test/setup.js'] },
});
