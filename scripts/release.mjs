import { mkdir, rm, cp } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const releaseDir = path.join(root, 'release');

async function main() {
  await rm(releaseDir, { recursive: true, force: true });
  await mkdir(releaseDir, { recursive: true });
  await cp(distDir, releaseDir, { recursive: true });
  console.log('Release folder created:', releaseDir);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
