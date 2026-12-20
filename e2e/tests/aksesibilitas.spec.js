import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { getTodayWib } from '../../api/src/shared/tanggalWib.js';

async function login(page) {
  await page.getByLabel('Nama pengguna').fill('admin');
  await page.getByLabel('Kata sandi').fill('boja-demo');
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).not.toHaveURL(/\/masuk/);
}

const SETTINGS_TABS = ['angka', 'daftar', 'resep', 'unggah', 'kualitas'];
const MAIN_ROUTES = [
  ['/', 'beranda'],
  ['/hitung', 'hitung'],
  ['/gudang', 'gudang'],
  ['/pesanan', 'pesanan'],
  ['/produksi', 'produksi'],
  ['/laporan', 'laporan'],
  ['/perkiraan', 'perkiraan'],
];

async function runPageAudit(page, label, issues, { isMobile }) {
  const scan = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  issues.push(
    ...scan.violations
      .filter((violation) => ['serious', 'critical'].includes(violation.impact))
      .map((violation) => ({
        halaman: label,
        id: violation.id,
        nodes: violation.nodes.map((node) => node.target),
      })),
  );
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  if (overflow) issues.push({ halaman: label, id: 'scroll-horizontal' });
  const scrollAreas = await page.evaluate(() => [...document.querySelectorAll('*')].filter((element) => {
    const style = getComputedStyle(element);
    const isAccessibleTable = element.matches('[tabindex="0"][role="region"][aria-label]');
    return !isAccessibleTable && element.getBoundingClientRect().width > 0 && ['auto', 'scroll'].includes(style.overflowX) && element.scrollWidth > element.clientWidth + 1;
  }).map((element) => element.outerHTML.slice(0, 180)));
  if (scrollAreas.length) issues.push({ halaman: label, id: 'scroll-horizontal-di-dalam', nodes: scrollAreas });
  if (!isMobile) return;
  const smallTargets = await page.evaluate(() => [...document.querySelectorAll('button:not(:disabled), a[href], input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled)')].flatMap((element) => {
    const target = element.matches('input[type="checkbox"], input[type="radio"]') ? element.closest('label') ?? element : element;
    const bounds = target.getBoundingClientRect();
    if (!bounds.width || !bounds.height || getComputedStyle(target).visibility === 'hidden') return [];
    return bounds.width < 44 || bounds.height < 44 ? [{ element: element.outerHTML.slice(0, 180), width: bounds.width, height: bounds.height }] : [];
  }));
  if (smallTargets.length) issues.push({ halaman: label, id: 'target-sentuh', nodes: smallTargets });
}

async function measureFocusContrast(page) {
  return page.evaluate(() => {
    const color = getComputedStyle(document.activeElement).outlineColor.match(/\d+/g).slice(0, 3).map(Number);
    const surface = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim().slice(1).match(/../g).map((part) => parseInt(part, 16));
    const luminance = (rgb) => rgb.map((channel) => channel / 255).map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
    const values = [luminance(color), luminance(surface)].sort((a, b) => b - a);
    return (values[0] + 0.05) / (values[1] + 0.05);
  });
}

for (const theme of ['light', 'dark']) {
  for (const width of [375, 1280]) {
    const isMobile = width === 375;
    test(`alur utama bebas pelanggaran serius dan muat di ${width}px (${theme})`, async ({ page }) => {
      test.setTimeout(180000);
      await page.setViewportSize({ width, height: 812 });
      await page.emulateMedia({ colorScheme: theme });
      await page.addInitScript((selectedTheme) => {
        localStorage.setItem('boja-theme', selectedTheme);
      }, theme);
      const issues = [];
      const audit = (label) => runPageAudit(page, `${label}-${width}-${theme}`, issues, { isMobile });

      await page.goto('/masuk');
      await page.keyboard.press('Tab');
      const focusContrast = await measureFocusContrast(page);
      if (focusContrast < 3) issues.push({ halaman: 'masuk', id: 'kontras-fokus', ratio: focusContrast });
      await audit('masuk');
      await login(page);

      for (const [path, label] of MAIN_ROUTES) {
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        await audit(label);
        if (path === '/pesanan') {
          await page.getByRole('button', { name: 'Catat pesanan' }).click();
          const form = page.getByRole('dialog');
          await expect(form.getByLabel('Pemesan')).toBeVisible();
          await audit('form-pesanan');
          await page.keyboard.press('Escape');
          await expect(form).toBeHidden();
        }
      }

      for (const tabKey of SETTINGS_TABS) {
        await page.goto(`/pengaturan?tab=${tabKey}`);
        await page.waitForLoadState('networkidle');
        await audit(`pengaturan-${tabKey}`);
      }

      await page.getByRole('button', { name: 'Tanya AI' }).click();
      await expect(page.locator('.tanya-ai-panel')).toBeVisible();
      await audit('tanya-ai');
      await page.keyboard.press('Escape');
      await expect(page.locator('.tanya-ai-panel')).toBeHidden();

      expect(issues).toEqual([]);
    });
  }
}

async function tabTo(page, locator) {
  for (let attempts = 0; attempts < 100; attempts += 1) {
    if (await locator.evaluate((element) => document.activeElement === element)) {
      expect(await locator.evaluate((element) => getComputedStyle(element).outlineStyle)).not.toBe('none');
      return;
    }
    await page.keyboard.press('Tab');
  }
  throw new Error('Kontrol tidak dapat dicapai dengan Tab');
}

test('mencatat pesanan menggunakan keyboard', async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/masuk');
  await login(page);
  await page.goto('/pesanan');
  await tabTo(page, page.getByRole('button', { name: 'Catat pesanan' }));
  await page.keyboard.press('Enter');
  const form = page.getByRole('dialog');
  await expect(form.getByLabel('Pemesan')).toBeVisible();
  await tabTo(page, form.getByLabel('Pemesan'));
  await page.keyboard.press('ArrowDown');
  await tabTo(page, form.getByLabel('Tanggal pesan'));
  const [year, month, day] = getTodayWib().split('-');
  await page.keyboard.type(`${month}${day}${year}`);
  await tabTo(page, form.getByLabel('Tambah barang'));
  const pilihan = await form.getByLabel('Tambah barang').locator('option').evaluateAll((options) => options.findIndex((option) => option.value === 'AL'));
  for (let langkah = 0; langkah < pilihan; langkah += 1) await page.keyboard.press('ArrowDown');
  await tabTo(page, form.getByLabel('Jumlah Jamu Rempah Pagi'));
  await page.keyboard.type('1');
  await tabTo(page, form.getByRole('button', { name: 'Simpan pesanan' }));
  const saved = page.waitForResponse((response) => response.url().endsWith('/api/v1/pesanan') && response.request().method() === 'POST');
  await page.keyboard.press('Enter');
  expect((await saved).status()).toBe(201);
});
