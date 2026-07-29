import { rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(scriptDirectory, '..');
const distPath = resolve(projectRoot, 'dist');

if (dirname(distPath) !== projectRoot || !distPath.endsWith('dist')) {
  throw new Error(`Refusing to remove unexpected path: ${distPath}`);
}

await rm(distPath, { recursive: true, force: true });
console.log(`Prepared clean output directory: ${distPath}`);