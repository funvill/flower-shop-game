import { defineConfig } from 'vitest/config';
import pkg from './package.json';

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },   // shown in the about panel
  server: {
    port: 5173,
  },
  test: { globals: true, environment: 'node', include: ['tests/**/*.test.ts'] },
});
