import { test, expect } from '@playwright/test';

async function login(page) {
  await page.goto('/masuk');
  await page.getByLabel('Nama pengguna').fill('admin');
  await page.getByLabel('Kata sandi').fill('boja-demo');
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).not.toHaveURL(/\/masuk/);
}

test('alur Tanya AI ke tinjauan dan simpan rencana produksi', async ({ page }) => {
  test.setTimeout(120000);
  page.setDefaultTimeout(15000);
  await page.setViewportSize({ width: 1280, height: 812 });
  await login(page);

  let saveCount = 0;
  page.on('request', (request) => {
    if (request.url().endsWith('/api/v1/produksi') && request.method() === 'POST') {
      saveCount += 1;
    }
  });

  await page.getByRole('button', { name: 'Tanya AI' }).click();
  const aiPanel = page.locator('.tanya-ai-panel');
  await expect(aiPanel).toBeVisible();

  const questionInput = aiPanel.getByRole('textbox', { name: 'Tanya AI' });
  await questionInput.fill('Buatkan rencana produksi Jamu Rempah Pagi 500 sachet');

  const aiResponsePromise = page.waitForResponse(
    (response) => response.url().endsWith('/api/v1/ai/tanya') && response.request().method() === 'POST',
  );
  await aiPanel.getByRole('button', { name: 'Kirim' }).click();
  const aiResponse = await aiResponsePromise;
  expect(aiResponse.status()).toBe(200);
  const aiPayload = (await aiResponse.json()).data;
  expect(aiPayload.usulan).toEqual({
    jenis: 'hitung_produksi',
    produkId: 'AL',
    jumlah: 500,
    unit: 'pcs',
  });

  const reviewButton = aiPanel.getByRole('button', { name: 'Tinjau rencana' });
  await expect(reviewButton).toBeVisible();

  const previewPromise = page.waitForResponse(
    (response) => response.url().endsWith('/api/v1/hitung-produksi') && response.request().method() === 'POST',
  );
  await reviewButton.click();
  const previewResponse = await previewPromise;
  expect(previewResponse.status()).toBe(200);

  const reviewDrawer = page.getByRole('dialog', { name: 'Tinjau rencana produksi' });
  await expect(reviewDrawer).toBeVisible();
  await expect(reviewDrawer.getByText(/Mulai:/)).toBeVisible();
  await expect(reviewDrawer.getByText(/Selesai:/)).toBeVisible();
  expect(saveCount).toBe(0);

  await reviewDrawer.getByRole('button', { name: 'Ubah' }).click();
  const quantityInput = reviewDrawer.getByLabel('Jumlah sachet');
  await expect(quantityInput).toBeVisible();
  await quantityInput.fill('600');

  await expect(reviewDrawer.getByText('Draft diubah. Tekan Hitung ulang sebelum menyimpan rencana.')).toBeVisible();
  const saveButton = reviewDrawer.getByRole('button', { name: 'Simpan rencana' });
  await expect(saveButton).toBeDisabled();

  const recalculatePromise = page.waitForResponse(
    (response) => response.url().endsWith('/api/v1/hitung-produksi') && response.request().method() === 'POST',
  );
  await reviewDrawer.getByRole('button', { name: 'Hitung ulang' }).click();
  expect((await recalculatePromise).status()).toBe(200);
  await expect(saveButton).toBeEnabled();

  const savePlanPromise = page.waitForResponse(
    (response) => response.url().endsWith('/api/v1/produksi') && response.request().method() === 'POST',
  );
  await saveButton.click();
  const savedPlanResponse = await savePlanPromise;
  expect(savedPlanResponse.status()).toBe(201);
  const savedPlan = (await savedPlanResponse.json()).data;
  expect(savedPlan.kode).toMatch(/^PR-/);
  expect(saveCount).toBe(1);

  await expect(reviewDrawer.getByText(savedPlan.kode)).toBeVisible();
  const produksiLink = reviewDrawer.getByRole('link', { name: 'Lihat di Produksi' });
  await expect(produksiLink).toHaveAttribute('href', '/produksi');
  await produksiLink.click();

  await expect(page).toHaveURL(/\/produksi/);
  await expect(page.getByText(savedPlan.kode)).toBeVisible();

  await page.getByRole('button', { name: 'Tanya AI' }).click();
  await expect(aiPanel).toBeVisible();
  await aiPanel.getByRole('button', { name: 'Riwayat' }).click();
  await expect(aiPanel.getByText('Buatkan rencana produksi Jamu Rempah Pagi 500 sachet')).toBeVisible();
  await expect(aiPanel.getByRole('button', { name: 'Tinjau rencana' })).toHaveCount(0);
  await expect(aiPanel.getByRole('button', { name: 'Simpan rencana' })).toHaveCount(0);
});
