import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { isMain, validateName, writeNewFiles } from './files.js';

const MIGRATION_NUMBER_WIDTH = 3;

export function makeMigration(targetDir, name) {
  validateName(name, /^[a-z]+(?:_[a-z]+)*$/);
  const directory = join(targetDir, 'migrations');
  const files = existsSync(directory) ? readdirSync(directory) : [];
  const numbers = files.map((file) => Number(file.match(/^(\d{3})_/)?.[1] || 0));
  const next = String(Math.max(0, ...numbers) + 1).padStart(MIGRATION_NUMBER_WIDTH, '0');
  const filename = `migrations/${next}_${name}.sql`;
  writeNewFiles(targetDir, { [filename]: '-- Up Migration\n\n-- Down Migration\n' });
  return filename;
}
if (isMain(import.meta.url)) console.log(makeMigration(process.cwd(), process.argv[2]));
