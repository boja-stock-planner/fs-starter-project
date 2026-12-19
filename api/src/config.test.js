import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';

const env = {
  DATABASE_URL: 'postgres://boja:boja@localhost:5433/boja_test',
  ADMIN_USERNAME: 'admin',
  ADMIN_PASSWORD_HASH: 'hash',
  JWT_SECRET: 'x'.repeat(32),
};

describe('loadConfig', () => {
  it('loads a frozen configuration with defaults', () => {
    const config = loadConfig({ ...env, PORT: '' });
    expect(Object.isFrozen(config)).toBe(true);
    expect(config).toMatchObject({ port: 3000, sessionTtlDays: 7, sessionVersion: 1, mlMode: 'mock' });
  });

  it('validates ML service configuration', () => {
    expect(() => loadConfig({ ...env, ML_MODE: 'http' })).toThrow('ML_BASE_URL');
    expect(() => loadConfig({ ...env, ML_MODE: 'lain' })).toThrow('ML_MODE');
    expect(loadConfig(env).mlMockSkenario).toBe('normal');
    expect(() => loadConfig({ ...env, ML_MOCK_SKENARIO: 'lain' })).toThrow('ML_MOCK_SKENARIO');
    expect(loadConfig({ ...env, ML_MOCK_SKENARIO: 'ambigu' }).mlMockSkenario).toBe('ambigu');
    expect(loadConfig({ ...env, ML_MOCK_SKENARIO: 'resep' }).mlMockSkenario).toBe('resep');
  });

  it('reports invalid environment names', () => {
    expect(() => loadConfig({ ...env, JWT_SECRET: 'short' })).toThrow('JWT_SECRET');
  });
  it('keeps ongkir disabled with an empty key and validates mock scenarios', () => {
    expect(loadConfig({ ...env, ONGKIR_API_KEY: '' })).toMatchObject({ ongkirMode: 'http', ongkirApiKey: '', ongkirMockSkenario: 'normal' });
    expect(loadConfig({ ...env, ONGKIR_MODE: 'mock', ONGKIR_MOCK_SKENARIO: 'kunci-salah' }).ongkirMockSkenario).toBe('kunci-salah');
    expect(() => loadConfig({ ...env, ONGKIR_MOCK_SKENARIO: 'lain' })).toThrow('ONGKIR_MOCK_SKENARIO');
  });
});
