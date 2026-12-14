import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

// Published on GitHub Pages under /beatgrid/; beats live in the browser, there is no server.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/beatgrid/' : '/',
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.*', 'src/test/**', 'src/main.tsx'],
      // the music model is plain logic and should stay almost fully covered
      thresholds: { 'src/music/**': { lines: 90 } },
    },
  },
}));
