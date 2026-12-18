import { test, expect } from '@playwright/test';

test('alur MVP dari unggah sampai Tanya AI di HP', async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByLabel('Nama pengguna').fill('admin');
  await page.getByLabel('Kata sandi').fill('boja-demo');
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).not.toHaveURL(/\/masuk/);

  await page.goto('/pengaturan');
  await page.getByRole('combobox', { name: 'Bagian pengaturan' }).selectOption('unggah');
  await page.getByLabel('Pilih file').setInputFiles({ name: 'e2e.csv', mimeType: 'text/csv', buffer: Buffer.from('no_pesan,tanggal,pemesan_kode,produk_id,qty,unit,harga,nilai\nE2E-001,2026-12-01,0001,AL,500,pcs,3625,1812500\n') });
  await page.getByRole('button', { name: 'Pratinjau' }).click();
  await expect(page.locator('main').getByText('1 baris diperiksa, 1 dipakai. 0 dilewati.')).toBeVisible();
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByText('Perubahan tersimpan.')).toBeVisible();

  await page.goto('/perkiraan');
  await expect(page.getByText('Perkiraan contoh, belum dari model DS')).toBeVisible();
  const refresh = page.waitForResponse((response) => response.url().endsWith('/api/v1/perkiraan/refresh') && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Perbarui perkiraan' }).click();
  expect((await refresh).status()).toBe(202);

  await page.goto('/gudang');
  await page.getByLabel('Jamu Rempah Pagi').fill('0');
  const reason = page.getByLabel(/Alasan selisih/);
  if (await reason.isVisible()) await reason.fill('Hitung rak E2E');
  const count = page.waitForResponse((response) => response.url().endsWith('/api/v1/gudang/hitung-rak') && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Simpan hitung rak' }).click();
  expect((await count).status()).toBe(201);

  await page.goto('/');
  await expect(page.getByText('Jamu Rempah Pagi')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Kenapa?' }).first()).toBeVisible();
  await page.goto('/hitung');
  await expect(page.getByRole('heading', { name: 'Bahan yang perlu disiapkan' })).toBeVisible();
  await page.getByRole('button', { name: 'Tanya AI' }).click();
  await page.getByRole('textbox', { name: 'Tanya AI' }).fill('Berapa bahan produksi?');
  await page.getByRole('button', { name: 'Kirim' }).click();
  await expect(page.getByText(/Ini jawaban contoh/)).toBeVisible();
});
