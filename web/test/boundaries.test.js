import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, join, basename } from 'node:path';
import { spawnSync } from 'node:child_process';

const featuresDir = resolve('src/features');
let probeDir, otherDir;
afterEach(() => { if (probeDir) rmSync(probeDir, { recursive: true, force: true }); if (otherDir) rmSync(otherDir, { recursive: true, force: true }); });

describe('aturan batas web', () => {
  it('rejects an import from another feature', () => {
    probeDir = mkdtempSync(join(featuresDir, 'boundary-probe-'));
    otherDir = mkdtempSync(join(featuresDir, 'boundary-other-'));
    writeFileSync(join(probeDir, 'probe.js'), `import '../${basename(otherDir)}/probe.js';\n`);
    writeFileSync(join(otherDir, 'probe.js'), 'export const probe = 1;\n');
    const check = spawnSync('npm', ['run', 'lint:boundaries'], { encoding: 'utf8' });
    if (check.error) throw check.error;
    expect(check.status).not.toBe(0);
    expect(check.stdout + check.stderr).toContain('no-cross-feature-imports');
  });

  it('rejects hex colors inside template literals', () => {
    probeDir = mkdtempSync(join(featuresDir, 'color-template-'));
    writeFileSync(join(probeDir, 'Probe.jsx'), 'export const Probe = () => <p style={{color: `#abc`}}>Uji</p>;\n');
    const check = spawnSync('npm', ['run', 'lint'], { encoding: 'utf8' });
    if (check.error) throw check.error;
    expect(check.status).not.toBe(0);
    expect(check.stdout + check.stderr).toContain('Gunakan token warna');
  });

  it('rejects hard-coded hex colors in JSX', () => {
    probeDir = mkdtempSync(join(featuresDir, 'color-probe-'));
    writeFileSync(join(probeDir, 'Probe.jsx'), "export const Probe = () => <p style={{color: '#abcdef'}}>Uji</p>;\n");
    const check = spawnSync('npm', ['run', 'lint'], { encoding: 'utf8' });
    if (check.error) throw check.error;
    expect(check.status).not.toBe(0);
    expect(check.stdout + check.stderr).toContain('Gunakan token warna');
  });
});
