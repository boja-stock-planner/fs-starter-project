import { beforeAll, describe, expect, it } from 'vitest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../app.js';

const config = {
  adminUsername: 'admin',
  jwtSecret: 'test-secret-with-at-least-32-characters',
  sessionVersion: 2,
  sessionTtlDays: 7,
  demoMode: false,
  isProduction: false,
};
let app;
beforeAll(async () => {
  config.adminPasswordHash = await bcrypt.hash('sandi-benar', 4);
  app = createApp({ config });
});

describe('admin authentication', () => {
  it('sets an HTTP-only session cookie on login and identifies the admin', async () => {
    const login = await request(app)
      .post('/api/v1/auth/masuk')
      .send({ username: 'admin', password: 'sandi-benar' });
    expect(login.status).toBe(200);
    expect(login.body).toEqual({ data: { id: 'admin', username: 'admin', role: 'admin' } });
    const cookie = login.headers['set-cookie'][0];
    expect(cookie).toMatch(/sid=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\//);
    const response = await request(app).get('/api/v1/auth/saya').set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { id: 'admin', username: 'admin', role: 'admin' } });
  });

  it('returns the same error for an incorrect username or password', async () => {
    const first = await request(createApp({ config }))
      .post('/api/v1/auth/masuk')
      .send({ username: 'wrong', password: 'sandi-benar' });
    const second = await request(createApp({ config }))
      .post('/api/v1/auth/masuk')
      .send({ username: 'admin', password: 'wrong' });
    expect(first.status).toBe(401);
    expect(second.status).toBe(401);
    expect(first.body.error.message).toBe('Username atau sandi salah.');
    expect(second.body.error.message).toBe(first.body.error.message);
  });

  it('validates missing password', async () => {
    const response = await request(createApp({ config }))
      .post('/api/v1/auth/masuk')
      .send({ username: 'admin' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.fields.password).toBeTruthy();
  });

  it('locks the sixth failed login', async () => {
    const isolated = createApp({ config });
    for (let attempt = 0; attempt < 5; attempt++)
      expect(
        (
          await request(isolated)
            .post('/api/v1/auth/masuk')
            .send({ username: 'admin', password: 'wrong' })
        ).status,
      ).toBe(401);
    const response = await request(isolated)
      .post('/api/v1/auth/masuk')
      .send({ username: 'admin', password: 'wrong' });
    expect(response.status).toBe(429);
    expect(response.body.error).toMatchObject({
      code: 'LOGIN_LOCKED',
      message: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.',
    });
    expect(response.headers['retry-after']).toBeTruthy();
  });

  it('rejects missing or outdated sessions while health remains public', async () => {
    const token = jwt.sign({ sub: 'admin', ver: 1 }, config.jwtSecret);
    for (const cookie of ['', `sid=${token}`]) {
      const response = await request(app).get('/api/v1/auth/saya').set('Cookie', cookie);
      expect(response.status).toBe(401);
      expect(response.body.error.message).toBe('Sesi berakhir, silakan masuk lagi.');
    }
    expect((await request(app).get('/api/v1/health')).status).toBe(200);
  });

  it('rejects a signed session for an unknown account', async () => {
    const token = jwt.sign({ sub: 'tidak-dikenal', ver: config.sessionVersion }, config.jwtSecret);
    const response = await request(app).get('/api/v1/auth/saya').set('Cookie', `sid=${token}`);
    expect(response.status).toBe(401);
  });

  it('keeps the account id stable when the username changes', async () => {
    const renamed = createApp({ config: { ...config, adminUsername: 'pemilik' } });
    const login = await request(renamed).post('/api/v1/auth/masuk').send({ username: 'pemilik', password: 'sandi-benar' });
    expect(login.body.data).toEqual({ id: 'admin', username: 'pemilik', role: 'admin' });
    const response = await request(renamed).get('/api/v1/auth/saya').set('Cookie', login.headers['set-cookie'][0]);
    expect(response.body.data).toEqual(login.body.data);
  });

  it('clears the cookie on logout', async () => {
    const response = await request(app).post('/api/v1/auth/keluar');
    expect(response.status).toBe(204);
    expect(response.headers['set-cookie'][0]).toMatch(/sid=;/);
  });
});
