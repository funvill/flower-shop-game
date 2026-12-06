// npm run script: rewrites the generated part of docs/01.script.md from src/story/script.ts.
// Runs the TypeScript with Node's built-in type stripping (Node 22.18+ / 23.6+, no flag). The
// game's modules import each other without a file extension (Vite style), which Node does not
// resolve, so a small resolve hook tries the same path with ".ts".
import { readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (e) {
      if (e?.code === 'ERR_MODULE_NOT_FOUND' && /^\.\.?\//.test(specifier) && !/\.[a-z]+$/i.test(specifier)) {
        return next(`${specifier}.ts`, context);
      }
      throw e;
    }
  },
});

const { spliceScript } = await import('../src/story/render.ts');

const file = new URL('../docs/01.script.md', import.meta.url);
const before = readFileSync(file, 'utf8');
const eol = before.includes('\r\n') ? '\r\n' : '\n';
const after = spliceScript(before.replace(/\r\n/g, '\n')).replace(/\n/g, eol);

if (after === before) {
  console.log('docs/01.script.md is up to date.');
} else {
  writeFileSync(file, after);
  console.log('docs/01.script.md rewritten from src/story/script.ts.');
}
