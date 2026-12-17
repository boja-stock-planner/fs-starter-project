import { isMain, validateName, writeNewFiles } from './files.js';

export function makeSeeder(targetDir, name) {
  validateName(name, /^[a-z]+(?:-[a-z]+)*$/);
  const filename = `seeds/skenario/${name}.js`;
  writeNewFiles(targetDir, { [filename]: 'export async function applySkenario(db) {\n  void db;\n}\n' });
  return filename;
}
if (isMain(import.meta.url)) console.log(makeSeeder(process.cwd(), process.argv[2]));
