import { isMain, toCamelCase, validateName, writeNewFiles } from './files.js';
import { moduleFiles } from './templates/module.js';

export function makeModule(targetDir, name) {
  validateName(name, /^[a-z]+(?:-[a-z]+)*$/);
  const symbol = toCamelCase(name);
  writeNewFiles(targetDir, moduleFiles(name, symbol));
  return `{ path: '/${name}', createRoutes: ${symbol}Routes },`;
}
if (isMain(import.meta.url)) console.log(makeModule(process.cwd(), process.argv[2]));
