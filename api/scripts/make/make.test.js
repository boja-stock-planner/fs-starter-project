import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { ESLint } from 'eslint';
import { makeModule } from './makeModule.js';
import { makeMigration } from './makeMigration.js';
import { makeSeeder } from './makeSeeder.js';

const directories = [];
function makeDirectory() {
  const directory = mkdtempSync(join(tmpdir(), 'boja-generator-'));
  directories.push(directory);
  return directory;
}
afterEach(() => { for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true }); });

describe('API generators', () => {
  it('creates a module without overwriting and rejects unsafe names', async () => {
    const directory = makeDirectory();
    makeModule(directory, 'gudang');
    const moduleDir = join(directory, 'src/modules/gudang');
    expect(readdirSync(moduleDir).sort()).toEqual(['gudang.repo.js', 'gudang.routes.js', 'gudang.rules.js', 'gudang.schema.js', 'gudang.service.js', 'gudang.test.js']);
    expect(() => makeModule(directory, 'gudang')).toThrow();
    expect(() => makeModule(directory, '../x')).toThrow();
    expect(() => execFileSync(process.execPath, [resolve('../node_modules/dependency-cruiser/bin/dependency-cruiser.mjs'), '--config', resolve('.dependency-cruiser.cjs'), join(directory, 'src')], { stdio: 'pipe' })).not.toThrow();
    const eslint = new ESLint({ cwd: resolve('.'), overrideConfigFile: resolve('eslint.config.js') });
    for (const name of readdirSync(moduleDir)) {
      const [checked] = await eslint.lintText(readFileSync(join(moduleDir, name), 'utf8'), { filePath: `src/modules/gudang/${name}` });
      expect(checked.errorCount).toBe(0);
    }
  });
  it('numbers migrations and creates scenario seeders', () => {
    const directory = makeDirectory();
    mkdirSync(join(directory, 'migrations'), { recursive: true });
    writeFileSync(join(directory, 'migrations/001_awal.sql'), '');
    makeMigration(directory, 'tambah_kolom_kurir');
    expect(readFileSync(join(directory, 'migrations/002_tambah_kolom_kurir.sql'), 'utf8')).toContain('-- Down Migration');
    makeSeeder(directory, 'gudang-belum-dihitung');
    expect(readFileSync(join(directory, 'seeds/skenario/gudang-belum-dihitung.js'), 'utf8')).toContain('applySkenario');
    expect(() => makeMigration(directory, 'Gudang Baru')).toThrow();
    expect(() => makeSeeder(directory, '../x')).toThrow();
    expect(() => makeSeeder(directory, 'gudang-belum-dihitung')).toThrow();
  });
  it('rejects an unknown scenario before connecting to a database', () => {
    try {
      execFileSync('node', ['scripts/seedDemo.js', '--skenario', 'tidak-ada'], { cwd: resolve('.'), env: { ...process.env, DATABASE_URL: 'postgres://invalid/boja_test' }, stdio: 'pipe' });
      throw new Error('Expected failure');
    } catch (error) {
      expect(error.stderr.toString()).toContain('Skenario tidak-ada tidak ditemukan');
    }
  });
});
