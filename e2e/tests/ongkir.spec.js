import { test, expect } from '@playwright/test';

test('pemesan dapat disimpan saat kunci ongkir kosong', async ({ page }) => {
  await page.goto('/masuk');
  await page.getByLabel('Nama pengguna').fill('admin');
  await page.getByLabel('Kata sandi').fill('boja-demo');
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).not.toHaveURL(/\/masuk/);
  await page.goto('/pengaturan');
  await page.getByRole('tab', { name: 'Daftar pemesan & produk' }).click();
  const card = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Pemesan', exact: true }) });
  await card.getByRole('button', { name: 'Tambah' }).click();
  await card.getByLabel('Nama', { exact: true }).fill('Warung Tanpa Ongkir');
  await card.getByLabel('Kode', { exact: true }).fill('E2E-ONGKIR');
  await card.getByLabel('Area', { exact: true }).fill('Bogor');
  const saved = page.waitForResponse((response) => response.url().endsWith('/api/v1/pemesan') && response.request().method() === 'POST');
  await card.getByRole('button', { name: 'Simpan perubahan' }).click();
  const response = await saved;
  expect(response.status()).toBe(201);
  expect((await response.json()).data.tujuanOngkirId).toBeNull();
});
