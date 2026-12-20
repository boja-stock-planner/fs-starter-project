import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createFixtureResponder } from './visualFixtures.js';

const output = 'docs/revisi-visual/evidence/task-7-review';
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
  for (const width of [375, 1280]) {
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport: { width, height: 812 }, colorScheme: theme, locale: 'id-ID', timezoneId: 'Asia/Jakarta' });
      await context.addInitScript((selectedTheme) => localStorage.setItem('boja-theme', selectedTheme), theme);
      const respond = createFixtureResponder('ramai');
      await context.route('**/api/v1/**', async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.pathname === '/api/v1/ai/tanya' && request.method() === 'POST') return route.fulfill({ json: { data: { id: 'review-1', intent: 'data_produksi', status: 'ok', jawaban: 'Usulan rencana siap ditinjau.', sumber: [], usulan: { jenis: 'hitung_produksi', produkId: 'AL', jumlah: 1500, unit: 'pcs' } } } });
        if (url.pathname === '/api/v1/hitung-produksi' && request.method() === 'POST') {
          const requestBody = request.postDataJSON();
          if (requestBody.sachet?.[0]?.qty !== 1500) throw new Error('Jumlah usulan tidak sesuai fixture hitung');
          return route.fulfill({ json: { data: { totalSachet: 1500, bubukKg: 7.5, mentahKg: 8.33, giling: [{ nama: 'Jahe merah', bubukKg: 7.5, mentahKg: 8.33 }], luar: [], kemasan: [{ nama: 'Sachet foil', jumlah: 1500 }], jadwal: { hariGiling: 1, hariKemas: 1, mulai: '2026-12-17', selesai: '2026-12-18', sampaiTujuan: '2027-01-01', hari: [] }, peringatan: [], teksWa: '' } } });
        }
        const response = respond(request.method(), url.pathname, url.searchParams);
        if (!response) throw new Error(`Fixture missing: ${request.method()} ${url.pathname}`);
        return route.fulfill({ status: response.status, json: response.body });
      });
      const page = await context.newPage();
      await page.clock.setFixedTime(new Date('2026-12-16T02:00:00Z'));
      await page.goto('http://127.0.0.1:5199/', { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: 'Tanya AI' }).click();
      await page.getByRole('textbox', { name: 'Tanya AI' }).fill('Buat rencana produksi Rempah Pagi 1500 sachet');
      await page.getByRole('button', { name: 'Kirim' }).click();
      await page.getByRole('button', { name: 'Tinjau rencana' }).click();
      await page.getByRole('dialog', { name: 'Tinjau rencana produksi' }).waitFor();
      await page.screenshot({ path: `${output}/review-${width}-${theme}.png`, animations: 'disabled' });
      await context.close();
    }
  }
} finally {
  await browser.close();
}
