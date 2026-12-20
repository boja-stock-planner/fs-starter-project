import { test, expect } from '@playwright/test';
import { createFixtureResponder } from '../scripts/visualFixtures.js';

const FIXED_TIME_ISO = '2026-12-16T02:00:00Z';
const OVERLAP_TOLERANCE_PX = 1;
const ALIGNMENT_TOLERANCE_PX = 16;
const MAX_BUTTON_LINE_HEIGHT_PX = 48;

async function setupCrowdedFixtures(page, { width, height = 812, theme = 'light' }) {
  await page.setViewportSize({ width, height });
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript((selectedTheme) => {
    localStorage.setItem('boja-theme', selectedTheme);
  }, theme);
  await page.clock.setFixedTime(new Date(FIXED_TIME_ISO));

  const respond = createFixtureResponder('ramai');
  const unmocked = new Set();
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const parsedUrl = new URL(request.url());
    const result = respond(request.method(), parsedUrl.pathname, parsedUrl.searchParams);
    if (!result) {
      unmocked.add(`${request.method()} ${parsedUrl.pathname}`);
      return route.fulfill({
        status: 404,
        json: { error: { message: `Unmocked endpoint: ${parsedUrl.pathname}` } },
      });
    }
    if (result.status === 204) return route.fulfill({ status: 204 });
    return route.fulfill({ status: result.status, json: result.body });
  });
  return unmocked;
}

function boxesOverlap(first, second, tolerance = OVERLAP_TOLERANCE_PX) {
  return (
    first.left < second.right - tolerance &&
    first.right > second.left + tolerance &&
    first.top < second.bottom - tolerance &&
    first.bottom > second.top + tolerance
  );
}

for (const theme of ['light', 'dark']) {
  for (const width of [375, 1280]) {
    test(`judul dan tombol tutup drawer sejajar (${width}px, ${theme})`, async ({ page }) => {
      const unmocked = await setupCrowdedFixtures(page, { width, theme });
      await page.goto('/pesanan', { waitUntil: 'networkidle' });

      await page.getByRole('button', { name: 'Catat pesanan' }).click();
      const drawer = page.getByRole('dialog');
      await expect(drawer.locator('.drawer-header')).toBeVisible();

      const alignment = await drawer.evaluate((root) => {
        const header = root.querySelector('.drawer-header');
        const title = root.querySelector('.drawer-header h2');
        const closeBtn = root.querySelector('.drawer-close');
        const headerRect = header.getBoundingClientRect();
        const titleRect = title.getBoundingClientRect();
        const closeRect = closeBtn.getBoundingClientRect();
        const titleCenterY = titleRect.top + titleRect.height / 2;
        const closeCenterY = closeRect.top + closeRect.height / 2;
        const headerCenterY = headerRect.top + headerRect.height / 2;
        return {
          titleRect: titleRect.toJSON(),
          closeRect: closeRect.toJSON(),
          centerDiff: Math.abs(titleCenterY - closeCenterY),
          titleTopWithinHeader: titleRect.top >= headerRect.top - 2 && titleRect.bottom <= headerRect.bottom + 2,
          closeTopWithinHeader: closeRect.top >= headerRect.top - 2 && closeRect.bottom <= headerRect.bottom + 2,
          headerCenterDiff: Math.abs(headerCenterY - closeCenterY),
        };
      });

      expect(alignment.titleTopWithinHeader).toBe(true);
      expect(alignment.closeTopWithinHeader).toBe(true);
      expect(alignment.centerDiff).toBeLessThanOrEqual(ALIGNMENT_TOLERANCE_PX);
      expect(boxesOverlap(alignment.titleRect, alignment.closeRect)).toBe(false);
      expect([...unmocked]).toEqual([]);

      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Lihat nota' }).first().click();
      await expect(drawer.getByText('Nota No.').first()).toBeVisible();

      const detailAlignment = await drawer.evaluate((root) => {
        const titleRect = root.querySelector('.drawer-header h2').getBoundingClientRect();
        const closeRect = root.querySelector('.drawer-close').getBoundingClientRect();
        return {
          titleRect: titleRect.toJSON(),
          closeRect: closeRect.toJSON(),
          sameBand: titleRect.top < closeRect.bottom && titleRect.bottom > closeRect.top,
        };
      });
      expect(detailAlignment.sameBand).toBe(true);
      expect(boxesOverlap(detailAlignment.titleRect, detailAlignment.closeRect)).toBe(false);
    });
  }

  test(`header 1280px saat Tanya AI dock terbuka tidak saling tumpang tindih (${theme})`, async ({ page }) => {
    const unmocked = await setupCrowdedFixtures(page, { width: 1280, theme });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Tanya AI' }).click();
    await expect(page.locator('.tanya-ai-panel.ai-dock')).toBeVisible();

    const layout = await page.evaluate(() => {
      const topbar = document.querySelector('.topbar');
      const aiPanel = document.querySelector('.tanya-ai-panel.ai-dock');
      const items = [
        ...topbar.querySelectorAll('.logo, #topNav a, .theme-toggle, .ai-trigger, .account-menu summary'),
      ]
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
        })
        .map((element) => ({
          label: (element.getAttribute('aria-label') || element.textContent || element.className).trim().slice(0, 40),
          rect: element.getBoundingClientRect().toJSON(),
        }));

      const navLinks = [...topbar.querySelectorAll('#topNav a')].map((element) => ({
        label: (element.getAttribute('aria-label') || element.textContent).trim(),
        rect: element.getBoundingClientRect().toJSON(),
      }));

      return {
        topbarRect: topbar.getBoundingClientRect().toJSON(),
        aiPanelRect: aiPanel.getBoundingClientRect().toJSON(),
        items,
        navLinks,
        scrollOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });

    const overlaps = [];
    for (let firstIndex = 0; firstIndex < layout.items.length; firstIndex += 1) {
      for (let secondIndex = firstIndex + 1; secondIndex < layout.items.length; secondIndex += 1) {
        const first = layout.items[firstIndex];
        const second = layout.items[secondIndex];
        if (boxesOverlap(first.rect, second.rect)) {
          overlaps.push(`${first.label} <> ${second.label}`);
        }
      }
    }

    const panelCollisions = layout.items
      .filter((item) => boxesOverlap(item.rect, layout.aiPanelRect))
      .map((item) => item.label);

    expect(layout.scrollOverflow).toBe(false);
    expect(overlaps).toEqual([]);
    expect(panelCollisions).toEqual([]);
    expect([...unmocked]).toEqual([]);
  });

  for (const width of [375, 1280]) {
    test(`label sumbu X grafik 36 bulan tidak bertabrakan (${width}px, ${theme})`, async ({ page }) => {
      const unmocked = await setupCrowdedFixtures(page, { width, theme });
      await page.goto('/laporan', { waitUntil: 'networkidle' });
      const labels = page.locator('.laporan-chart .chart-x-label');
      await expect(labels.first()).toBeVisible();

      const labelBoxes = await labels.evaluateAll((elements) => elements.map((element) => ({
        text: element.textContent.trim(),
        rect: element.getBoundingClientRect().toJSON(),
      })));

      expect(labelBoxes.length).toBeGreaterThanOrEqual(2);
      const collisions = [];
      for (let firstIndex = 0; firstIndex < labelBoxes.length; firstIndex += 1) {
        for (let secondIndex = firstIndex + 1; secondIndex < labelBoxes.length; secondIndex += 1) {
          const first = labelBoxes[firstIndex];
          const second = labelBoxes[secondIndex];
          if (boxesOverlap(first.rect, second.rect, 0)) {
            collisions.push(`${first.text} <> ${second.text}`);
          }
        }
      }

      expect(collisions).toEqual([]);
      expect([...unmocked]).toEqual([]);
    });
  }

  test(`tanggal dan tombol aksi tabel pesanan tidak patah (${theme})`, async ({ page }) => {
    const unmocked = await setupCrowdedFixtures(page, { width: 1280, theme });
    await page.goto('/pesanan', { waitUntil: 'networkidle' });
    await expect(page.locator('.order-list tbody tr').first()).toBeVisible();

    const wrappingIssues = await page.evaluate((maxHeight) => {
      const issues = [];
      const rows = document.querySelectorAll('.order-list tbody tr');
      for (const row of rows) {
        const dateCell = row.querySelectorAll('td')[1];
        if (dateCell) {
          const walker = document.createTreeWalker(dateCell, NodeFilter.SHOW_TEXT);
          let textNode = walker.nextNode();
          while (textNode) {
            if (textNode.textContent.trim()) {
              const range = document.createRange();
              range.selectNodeContents(textNode);
              if (range.getClientRects().length > 1) {
                issues.push(`Tanggal patah: "${textNode.textContent.trim()}"`);
              }
            }
            textNode = walker.nextNode();
          }
        }
        const actionButtons = row.querySelectorAll('.order-row-actions button');
        for (const button of actionButtons) {
          const rect = button.getBoundingClientRect();
          if (rect.height > maxHeight) {
            issues.push(`Tombol aksi terlalu tinggi (${rect.height}px): "${button.textContent.trim()}"`);
          }
          const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
          let textNode = walker.nextNode();
          while (textNode) {
            if (textNode.textContent.trim()) {
              const range = document.createRange();
              range.selectNodeContents(textNode);
              if (range.getClientRects().length > 1) {
                issues.push(`Teks tombol patah: "${textNode.textContent.trim()}"`);
              }
            }
            textNode = walker.nextNode();
          }
        }
      }
      return issues;
    }, MAX_BUTTON_LINE_HEIGHT_PX);

    expect(wrappingIssues).toEqual([]);
    expect([...unmocked]).toEqual([]);
  });

  test(`grid KPI HP 375px rapi tanpa tumpang tindih atau kartu yatim (${theme})`, async ({ page }) => {
    const unmocked = await setupCrowdedFixtures(page, { width: 375, theme });
    for (const [path, label] of [['/', 'beranda'], ['/pesanan', 'pesanan'], ['/laporan', 'laporan']]) {
      await page.goto(path, { waitUntil: 'networkidle' });
      const grids = await page.evaluate(() => {
        const result = [];
        for (const container of document.querySelectorAll('.kpis')) {
          const containerRect = container.getBoundingClientRect();
          const cards = [...container.querySelectorAll('.kpi')]
            .filter((card) => card.getBoundingClientRect().width > 0)
            .map((card) => ({
              text: card.textContent.trim().slice(0, 30),
              rect: card.getBoundingClientRect().toJSON(),
            }));
          if (!cards.length) continue;
          const rows = [];
          for (const card of cards) {
            const matchedRow = rows.find((row) => Math.abs(row.top - card.rect.top) < 10);
            if (matchedRow) matchedRow.cards.push(card);
            else rows.push({ top: card.rect.top, cards: [card] });
          }
          result.push({ containerWidth: containerRect.width, cards, rows });
        }
        return result;
      });

      expect(grids.length, `KPI grid harus ada di ${label}`).toBeGreaterThan(0);
      for (const grid of grids) {
        for (let firstIndex = 0; firstIndex < grid.cards.length; firstIndex += 1) {
          for (let secondIndex = firstIndex + 1; secondIndex < grid.cards.length; secondIndex += 1) {
            expect(
              boxesOverlap(grid.cards[firstIndex].rect, grid.cards[secondIndex].rect),
              `KPI overlap di ${label}: ${grid.cards[firstIndex].text} <> ${grid.cards[secondIndex].text}`,
            ).toBe(false);
          }
        }
        const multiColRowExists = grid.rows.some((row) => row.cards.length >= 2);
        if (multiColRowExists) {
          const lastRow = grid.rows[grid.rows.length - 1];
          if (lastRow.cards.length === 1) {
            const orphanRatio = lastRow.cards[0].rect.width / grid.containerWidth;
            expect(
              orphanRatio,
              `Kartu KPI yatim setengah lebar di ${label}: ${lastRow.cards[0].text} (${orphanRatio.toFixed(2)})`,
            ).toBeGreaterThanOrEqual(0.9);
          }
        }
      }
    }
    expect([...unmocked]).toEqual([]);
  });
}
