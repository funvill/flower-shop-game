import { defineConfig, type Plugin } from 'vitest/config';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import pkg from './package.json';

/**
 * DEVELOPMENT ONLY: the dev panel's "Capture every scene" posts each picture of the canvas here, and it is saved as
 * `review/shots/<name>.png` (git-ignored) for review. Only on the dev server: nothing of it is in the build.
 */
function reviewShots(): Plugin {
  return {
    name: 'review-shots',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__shot', (req, res) => {
        const name = decodeURIComponent((req.url ?? '').replace(/^\//, '')).replace(/[^a-z0-9._-]/gi, '_');
        if (req.method !== 'POST' || !/\.(png|json)$/.test(name)) { res.statusCode = 400; res.end(); return; }
        const parts: Buffer[] = [];
        req.on('data', (c: Buffer) => parts.push(c));
        req.on('end', () => {
          const dir = join(process.cwd(), 'review', 'shots');
          mkdirSync(dir, { recursive: true });
          const body = Buffer.concat(parts).toString();
          if (name.endsWith('.json')) writeFileSync(join(dir, name), body);
          else writeFileSync(join(dir, name), Buffer.from(body.replace(/^data:image\/png;base64,/, ''), 'base64'));
          res.end('saved');
        });
      });
    },
  };
}

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },   // shown in the about panel
  plugins: [reviewShots()],
  server: {
    port: 5173,
  },
  test: { globals: true, environment: 'node', include: ['tests/**/*.test.ts'] },
});
