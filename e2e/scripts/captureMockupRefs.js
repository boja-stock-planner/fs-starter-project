import { mkdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve, join } from 'node:path';
import { chromium } from '@playwright/test';

const PAGES = ['beranda', 'pesanan', 'produksi', 'gudang', 'pola', 'perkiraan', 'hitung', 'catatan', 'pengaturan', 'cara'];
const WIDTHS = [375, 1280];
const THEMES = ['light', 'dark'];
const VIEWPORT_HEIGHT_PX = 812;
const rootDir = fileURLToPath(new URL('../..', import.meta.url));

export function listReferenceScreenshots() {
  return PAGES.flatMap((page) => WIDTHS.flatMap((width) => THEMES.map((theme) => ({ page, width, theme, filename: `${page}-${width}-${theme}.png` }))));
}

export async function captureMockupRefs() {
  const destination = join(rootDir, 'docs/ref');
  const mockupUrl = pathToFileURL(join(rootDir, 'mockup/index.html')).href;
  await mkdir(destination, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const width of WIDTHS) for (const theme of THEMES) {
      const context = await browser.newContext({ viewport: { width, height: VIEWPORT_HEIGHT_PX }, colorScheme: theme });
      const page = await context.newPage();
      await page.addInitScript((selectedTheme) => { try { localStorage.setItem('boja-theme', selectedTheme); } catch {} }, theme);
      await page.goto(mockupUrl, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      // The mockup opens on its login overlay, which would cover every page in the screenshot.
      await page.evaluate(() => { document.getElementById('login').hidden = true; });
      for (const reference of listReferenceScreenshots().filter((entry) => entry.width === width && entry.theme === theme)) {
        await page.evaluate((name) => { location.hash = name; }, reference.page);
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        await page.screenshot({ path: join(destination, reference.filename), fullPage: true });
      }
      await context.close();
    }
  } finally { await browser.close(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) await captureMockupRefs();
