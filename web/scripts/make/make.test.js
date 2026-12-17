import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { ESLint } from 'eslint';
import { execFileSync } from 'node:child_process';
import { makeFeature } from './makeFeature.js';
import { makeComponent } from './makeComponent.js';

const directories = [];
function makeDirectory() {
  const directory = mkdtempSync(join(tmpdir(), 'boja-web-generator-'));
  directories.push(directory);
  return directory;
}
afterEach(() => { for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true }); });

describe('web generators', () => {
  it('creates feature files and refuses unsafe names or overwrites', async () => {
    const directory = makeDirectory();
    makeFeature(directory, 'gudang');
    const featureDir = join(directory, 'src/features/gudang');
    expect(readdirSync(featureDir).sort()).toEqual(['GudangPage.jsx', 'GudangPage.test.jsx', 'gudang.copy.js', 'gudang.mocks.js', 'gudangApi.js']);
    expect(() => makeFeature(directory, 'gudang')).toThrow();
    expect(() => makeFeature(directory, '../x')).toThrow();
    expect(() => execFileSync(process.execPath, [resolve('../node_modules/dependency-cruiser/bin/dependency-cruiser.mjs'), '--config', resolve('.dependency-cruiser.cjs'), join(directory, 'src')], { stdio: 'pipe' })).not.toThrow();
    const eslint = new ESLint({ cwd: resolve('.'), overrideConfigFile: resolve('eslint.config.js') });
    for (const name of readdirSync(featureDir)) {
      const [checked] = await eslint.lintText(readFileSync(join(featureDir, name), 'utf8'), { filePath: `src/features/gudang/${name}` });
      expect(checked.errorCount).toBe(0);
    }
  });
  it('creates a component and refuses invalid names or overwrites', () => {
    const directory = makeDirectory();
    makeComponent(directory, 'Drawer');
    expect(readdirSync(join(directory, 'src/shared/ui')).sort()).toEqual(['Drawer.jsx', 'Drawer.test.jsx']);
    expect(() => makeComponent(directory, 'Drawer')).toThrow();
    expect(() => makeComponent(directory, 'Gudang Baru')).toThrow();
  });
});
