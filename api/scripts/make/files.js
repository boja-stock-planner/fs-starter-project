import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export function validateName(name, pattern) {
  if (!pattern.test(name || '')) throw new Error(`Nama tidak valid: ${name}`);
}
export function writeNewFiles(targetDir, files) {
  for (const name of Object.keys(files)) {
    if (existsSync(join(targetDir, name))) throw new Error(`File sudah ada: ${name}`);
  }
  for (const [name, content] of Object.entries(files)) {
    const path = join(targetDir, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content, { ['flag']: 'wx' });
  }
}
export function isMain(url) {
  return Boolean(process.argv[1]) && fileURLToPath(url) === resolve(process.argv[1]);
}
export function toCamelCase(name) {
  return name.replace(/-([a-z])/g, (match, letter) => letter.toUpperCase());
}
