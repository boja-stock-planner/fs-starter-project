import { isMain, validateName, writeNewFiles } from './files.js';

export function makeComponent(targetDir, name) {
  validateName(name, /^[A-Z][A-Za-z0-9]*$/);
  const directory = 'src/shared/ui';
  writeNewFiles(targetDir, {
    [`${directory}/${name}.jsx`]: `export function ${name}({ children }) {\n  return <div>{children}</div>;\n}\n`,
    [`${directory}/${name}.test.jsx`]: `import { describe, it } from 'vitest';\n\ndescribe('${name}', () => { it.todo('Menambahkan tes ${name}'); });\n`,
  });
  return `${directory}/${name}.jsx`;
}
if (isMain(import.meta.url)) console.log(makeComponent(process.cwd(), process.argv[2]));
