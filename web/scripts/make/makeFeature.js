import { isMain, toCamelCase, validateName, writeNewFiles } from './files.js';
import { featureFiles } from './templates/feature.js';

export function makeFeature(targetDir, name) {
  validateName(name, /^[a-z]+(?:-[a-z]+)*$/);
  const symbol = toCamelCase(name);
  const component = symbol[0].toUpperCase() + symbol.slice(1);
  writeNewFiles(targetDir, featureFiles(name, symbol, component));
  return `Router: <Route path="/${name}" element={<${component}Page />} />\nNavigation: { path: '/${name}', label: '${component}' }\nMocks: ...${symbol}Mocks`;
}
if (isMain(import.meta.url)) console.log(makeFeature(process.cwd(), process.argv[2]));
