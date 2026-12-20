import { test, expect } from '@playwright/test';
import { getTodayWib } from '../../api/src/shared/tanggalWib.js';

test('siklus pesanan, produksi, kirim, bayar, gudang dan catatan', async ({ page }) => {
  test.setTimeout(120000);
  page.setDefaultTimeout(15000);
  const tanggal = getTodayWib();
  await page.goto('/');
  await page.getByLabel('Nama pengguna').fill('admin');
  await page.getByLabel('Kata sandi').fill('boja-demo');
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).not.toHaveURL(/\/masuk/);
  const initialStock = (await (await page.request.get('/api/v1/gudang')).json()).data.produk.find((row) => row.produkId === 'AL').isi;

  await page.goto('/pesanan');
  await page.getByRole('button', { name: 'Catat pesanan' }).click();
  const orderForm = page.getByRole('dialog');
  await orderForm.getByRole('combobox', { name: 'Pemesan' }).selectOption({ index: 1 });
  await orderForm.getByLabel('Tanggal pesan').fill(tanggal);
  await orderForm.getByLabel('Tambah barang').selectOption('AL');
  await orderForm.getByLabel('Jumlah Jamu Rempah Pagi').fill('1');
  const savedOrder = page.waitForResponse((response) => response.url().endsWith('/api/v1/pesanan') && response.request().method() === 'POST');
  await orderForm.getByRole('button', { name: 'Simpan pesanan' }).click();
  const orderResponse = await savedOrder;
  expect(orderResponse.status()).toBe(201);
  const order = (await orderResponse.json()).data;
  await page.getByRole('row').filter({ has: page.locator('td:first-child').filter({ hasText: new RegExp(`^${order.no}(?:\\s|$)`) }) }).getByRole('button', { name: 'Lihat nota' }).click();
  await page.getByRole('button', { name: 'Koreksi', exact: true }).click();
  await page.getByLabel('Jumlah Jamu Rempah Pagi').fill('2');
  await page.getByRole('button', { name: 'Simpan koreksi' }).click();
  await page.getByLabel('Alasan').fill('Uji koreksi MS1');
  const correctedOrder = page.waitForResponse((response) => response.url().endsWith(`/api/v1/pesanan/${order.id}`) && response.request().method() === 'PATCH');
  await page.getByRole('dialog').last().getByRole('button', { name: 'Konfirmasi' }).click();
  const corrected = await correctedOrder;
  expect(corrected.status()).toBe(200);
  const total = (await corrected.json()).data.total;

  await page.goto('/hitung');
  await expect(page.getByRole('heading', { name: 'Mau buat apa?' })).toBeVisible();
  while (await page.getByRole('button', { name: 'Hapus baris' }).count())
    await page.getByRole('button', { name: 'Hapus baris' }).first().click();
  await page.getByRole('button', { name: 'Tambah racikan' }).click();
  await page.getByLabel('Racikan', { exact: true }).selectOption('AL');
  await page.getByLabel('Jumlah sachet').fill('500');
  await page.getByLabel('Mulai produksi').fill(tanggal);
  const savedPlan = page.waitForResponse((response) => response.url().endsWith('/api/v1/produksi') && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Simpan rencana' }).click();
  const planResponse = await savedPlan;
  expect(planResponse.status()).toBe(201);
  const plan = (await planResponse.json()).data;

  await page.goto('/produksi');
  await page.getByLabel('Pilih bulan').fill(tanggal.slice(0, 7));
  const production = page.getByRole('row').filter({ hasText: plan.kode });
  await production.getByRole('button', { name: 'Mulai dibuat' }).click();
  await production.getByRole('button', { name: 'Tandai selesai' }).click();
  await page.getByRole('button', { name: 'Simpan, tambahkan ke isi gudang' }).click();
  await expect(production).toContainText(/selesai/i);

  await page.goto('/pesanan');
  await page.getByRole('row').filter({ has: page.locator('td:first-child').filter({ hasText: new RegExp(`^${order.no}(?:\\s|$)`) }) }).getByRole('button', { name: 'Lihat nota' }).click();
  await page.getByRole('button', { name: 'Tandai dikirim' }).click();
  await page.getByLabel('Tanggal kirim').fill(tanggal);
  const send = page.waitForResponse((response) => response.url().endsWith(`/api/v1/pesanan/${order.id}/kirim`) && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Simpan pengiriman' }).click();
  expect((await send).status()).toBe(200);
  await page.getByRole('button', { name: 'Catat bayar' }).click();
  await page.getByLabel('Tanggal bayar').fill(tanggal);
  await page.getByLabel('Nominal diterima').fill(String(total));
  const payment = page.waitForResponse((response) => response.url().endsWith(`/api/v1/pesanan/${order.id}/pembayaran`) && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Simpan pembayaran' }).click();
  expect((await payment).status()).toBe(201);
  await expect(page.getByRole('dialog')).toContainText('Lunas');

  await page.goto('/gudang');
  await expect(page.getByRole('row').filter({ hasText: 'Jamu Rempah Pagi' }).getByRole('cell').nth(1)).toHaveText((initialStock + 500 - 2).toLocaleString('id-ID'));
  await page.goto('/catatan');
  await expect(page.getByRole('cell', { name: 'Uji koreksi MS1' })).toBeVisible();
});
