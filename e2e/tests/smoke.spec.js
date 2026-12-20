import { test, expect } from '@playwright/test';

async function login(page, password = 'boja-demo') {
  await page.goto('/');
  await expect(page).toHaveURL(/\/masuk/);
  await page.getByLabel('Nama pengguna').fill('admin');
  await page.getByLabel('Kata sandi').fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
}

test('masuk dan mengubah angka dasar', async ({ page }) => {
  await login(page);
  await page.getByLabel('Menu akun').click();
  await page.getByRole('navigation', { name: 'Menu lainnya' }).getByRole('link', { name: 'Pengaturan' }).click();
  const giling = page.getByLabel('Giling per hari');
  await expect(giling).toHaveValue('30');
  await giling.fill('35');
  await page.getByRole('button', { name: 'Simpan perubahan' }).click();
  await page.getByLabel('Alasan').fill('Uji E2E');
  await page.getByRole('dialog').getByRole('button', { name: 'Konfirmasi' }).click();
  await expect(page.getByText('Perubahan tersimpan.')).toBeVisible();
  await page.reload();
  await expect(giling).toHaveValue('35');
});

test('menolak sandi salah', async ({ page }) => {
  await login(page, 'salah');
  await expect(page.getByText('Username atau sandi salah.')).toBeVisible();
  await expect(page).toHaveURL(/\/masuk/);
});

test('menampilkan lima menu utama di HP', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await login(page);
  const navigation = page.getByRole('navigation', { name: 'Menu utama seluler' });
  await expect(navigation).toBeVisible();
  for (const label of ['Beranda', 'Pesanan', 'Produksi', 'Isi gudang', 'Laporan']) {
    await expect(navigation.getByRole('link', { name: label })).toBeVisible();
  }
});
