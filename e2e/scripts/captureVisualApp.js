import { existsSync } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createFixtureResponder } from './visualFixtures.js';

const ROOT_DIR = fileURLToPath(new URL('../..', import.meta.url));
const DEFAULT_OUTPUT_DIR = 'docs/revisi-visual/evidence/baseline';
const MANIFEST_PATH = join(ROOT_DIR, 'e2e/scripts/visualManifest.json');
const DEFAULT_VISUAL_PORT = 5184;
const VIEWPORT_HEIGHT_PX = 812;
const FIXED_TIME_ISO = '2026-12-16T02:00:00Z';
const FIXED_TIME_WIB_LABEL = '2026-12-16 09:00 WIB';
const LOCALE_ID = 'id-ID';
const TIMEZONE_JAKARTA = 'Asia/Jakarta';
const SCREENSHOT_TIMEOUT_MS = 60000;
const SERVER_POLL_INTERVAL_MS = 250;
const SERVER_WAIT_TIMEOUT_MS = 30000;
const TABLET_WIDTH_PX = 768;

const STATIC_ROUTES = [
  { name: 'beranda', route: '/', hasData: true },
  { name: 'pesanan', route: '/pesanan', hasData: true },
  { name: 'produksi', route: '/produksi', hasData: true },
  { name: 'gudang', route: '/gudang', hasData: true },
  { name: 'hitung', route: '/hitung', hasData: true },
  { name: 'pola', route: '/laporan', hasData: true },
  { name: 'perkiraan', route: '/perkiraan', hasData: true },
  { name: 'catatan', route: '/catatan', hasData: true },
  { name: 'cara', route: '/cara', hasData: false },
  { name: 'masuk', route: '/masuk', hasData: false },
  { name: 'pengaturan-angka', route: '/pengaturan?tab=angka', hasData: true },
  { name: 'pengaturan-daftar', route: '/pengaturan?tab=daftar', hasData: true },
  { name: 'pengaturan-resep', route: '/pengaturan?tab=resep', hasData: true },
  { name: 'pengaturan-unggah', route: '/pengaturan?tab=unggah', hasData: true },
  { name: 'pengaturan-kualitas', route: '/pengaturan?tab=kualitas', hasData: true },
];

const KOSONG_ROUTES = [
  { name: 'pesanan-kosong', route: '/pesanan', hasData: true },
  { name: 'produksi-kosong', route: '/produksi', hasData: true },
  { name: 'laporan-kosong', route: '/laporan', hasData: true },
];

function parseListEnv(envValue, fallback) {
  if (!envValue) return fallback;
  return envValue.split(',').map((item) => item.trim()).filter(Boolean);
}

function parseWidthsEnv(envValue) {
  if (!envValue) return [375, 1280];
  return envValue.split(',').map((item) => Number(item.trim())).filter((width) => width > 0);
}

function resolveReferencePng(captureName, width, theme) {
  const candidate = `docs/ref/${captureName}-${width}-${theme}.png`;
  return existsSync(join(ROOT_DIR, candidate)) ? candidate : null;
}

async function waitForServerReady(baseUrl) {
  const deadline = Date.now() + SERVER_WAIT_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch {
      // Server masih memulai.
    }
    await new Promise((resolve) => setTimeout(resolve, SERVER_POLL_INTERVAL_MS));
  }
  throw new Error(`Vite server pada ${baseUrl} tidak siap dalam ${SERVER_WAIT_TIMEOUT_MS}ms`);
}

function spawnIsolatedVite(port) {
  const child = spawn(
    'npm',
    ['run', 'dev', '-w', 'web', '--', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    { cwd: ROOT_DIR, stdio: 'ignore', detached: true },
  );
  child.unref();
  return child;
}

function shouldIncludeScenario(name, scenarioFilter) {
  if (!scenarioFilter) return true;
  return scenarioFilter.includes(name);
}

async function attachFixtureRouter(context, fixtureName, tracker, overrides = {}) {
  const respond = createFixtureResponder(fixtureName, overrides);
  await context.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const parsedUrl = new URL(request.url());
    const result = respond(request.method(), parsedUrl.pathname, parsedUrl.searchParams);
    if (!result) {
      const endpointKey = `${request.method()} ${parsedUrl.pathname}`;
      tracker.unmocked.add(endpointKey);
      return route.fulfill({
        status: 404,
        json: { error: { message: `Unmocked endpoint: ${endpointKey}` } },
      });
    }
    tracker.totalHits += 1;
    tracker.byPath[parsedUrl.pathname] = (tracker.byPath[parsedUrl.pathname] || 0) + 1;
    if (result.status === 204) return route.fulfill({ status: 204 });
    return route.fulfill({ status: result.status, json: result.body });
  });
}

async function createConfiguredContext(browser, width, theme, fixtureName, tracker, overrides = {}) {
  const context = await browser.newContext({
    viewport: { width, height: VIEWPORT_HEIGHT_PX },
    colorScheme: theme,
    locale: LOCALE_ID,
    timezoneId: TIMEZONE_JAKARTA,
  });
  await context.addInitScript((selectedTheme) => {
    localStorage.setItem('boja-theme', selectedTheme);
  }, theme);
  await attachFixtureRouter(context, fixtureName, tracker, overrides);
  return context;
}

async function preparePage(context) {
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(FIXED_TIME_ISO));
  return page;
}

async function navigateAndWait(page, baseUrl, routePath, allowLoginPage) {
  await page.goto(`${baseUrl}${routePath}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const heading = (await page.locator('h1').first().textContent()) || '';
  if (!allowLoginPage && heading.trim() === 'Masuk') {
    throw new Error(`Redirect tidak terduga ke halaman Masuk saat membuka ${routePath}`);
  }
  return heading.trim();
}

async function captureScreenshot(page, outputDir, captureName, width, theme) {
  const fileName = `${captureName}-${width}-${theme}.png`;
  const absolutePath = join(outputDir, fileName);
  await page.screenshot({
    path: absolutePath,
    fullPage: true,
    timeout: SCREENSHOT_TIMEOUT_MS,
    animations: 'disabled',
  });
  return {
    fileName,
    absolutePath,
    relativePath: join(process.env.VISUAL_OUTPUT_DIR || DEFAULT_OUTPUT_DIR, fileName),
  };
}

function createManifestEntry(details) {
  return {
    route: details.route,
    state: details.state,
    viewport: { width: details.width, height: VIEWPORT_HEIGHT_PX },
    theme: details.theme,
    fixedTime: FIXED_TIME_WIB_LABEL,
    locale: LOCALE_ID,
    timezone: TIMEZONE_JAKARTA,
    browserName: details.browserName,
    browserVersion: details.browserVersion,
    fixtureName: details.fixtureName,
    referencePng: resolveReferencePng(details.state, details.width, details.theme),
    actualPng: details.actualPng,
    fixtureHitCount: details.fixtureHitCount,
    hasData: details.hasData,
    notes: 'Dataset mockup dan aplikasi pada bukti audit 2026-12-20 tidak identik; baseline memakai fixture sintetis terisolasi.',
  };
}

async function runInteractiveState(page, baseUrl, routePath, actionFn, stateName, contextInfo) {
  const hitsBefore = contextInfo.tracker.totalHits;
  try {
    await navigateAndWait(page, baseUrl, routePath, false);
    await actionFn(page);
    await page.evaluate(() => document.fonts.ready);
    const shot = await captureScreenshot(page, contextInfo.outputDir, stateName, contextInfo.width, contextInfo.theme);
    const hitsAfter = contextInfo.tracker.totalHits;
    contextInfo.entries.push(createManifestEntry({
      route: routePath,
      state: stateName,
      width: contextInfo.width,
      theme: contextInfo.theme,
      browserName: contextInfo.browserName,
      browserVersion: contextInfo.browserVersion,
      fixtureName: contextInfo.fixtureName,
      actualPng: shot.relativePath,
      fixtureHitCount: hitsAfter - hitsBefore,
      hasData: true,
    }));
  } catch (error) {
    contextInfo.captureErrors.push({
      state: stateName,
      route: routePath,
      width: contextInfo.width,
      theme: contextInfo.theme,
      message: error.message,
    });
  }
}

async function captureStaticRoutesForContext(page, baseUrl, routes, scenarioFilter, contextInfo) {
  for (const item of routes) {
    if (!shouldIncludeScenario(item.name, scenarioFilter)) continue;
    const hitsBefore = contextInfo.tracker.totalHits;
    await navigateAndWait(page, baseUrl, item.route, item.name === 'masuk');
    const shot = await captureScreenshot(page, contextInfo.outputDir, item.name, contextInfo.width, contextInfo.theme);
    const hitsAfter = contextInfo.tracker.totalHits;
    contextInfo.entries.push(createManifestEntry({
      route: item.route,
      state: item.name,
      width: contextInfo.width,
      theme: contextInfo.theme,
      browserName: contextInfo.browserName,
      browserVersion: contextInfo.browserVersion,
      fixtureName: contextInfo.fixtureName,
      actualPng: shot.relativePath,
      fixtureHitCount: hitsAfter - hitsBefore,
      hasData: item.hasData,
    }));
  }
}

async function captureInteractiveStatesForContext(page, baseUrl, scenarioFilter, contextInfo) {
  const interactiveList = [
    {
      name: 'akun-open',
      route: '/',
      run: async (activePage) => {
        await activePage.getByLabel('Menu akun').click();
      },
    },
    {
      name: 'ai-open',
      route: '/',
      run: async (activePage) => {
        await activePage.getByRole('button', { name: 'Tanya AI' }).click();
      },
    },
    {
      name: 'drawer-pesanan-baru',
      route: '/pesanan',
      run: async (activePage) => {
        await activePage.getByRole('button', { name: 'Catat pesanan' }).click();
      },
    },
    {
      name: 'drawer-pesanan-detail',
      route: '/pesanan',
      run: async (activePage) => {
        await activePage.getByRole('button', { name: 'Lihat nota' }).first().click();
        await activePage.getByText('Nota No.').first().waitFor({ state: 'visible', timeout: 5000 });
      },
    },
    {
      name: 'drawer-produksi-detail',
      route: '/produksi',
      run: async (activePage) => {
        await activePage.getByRole('button', { name: 'Ubah' }).first().click();
        await activePage.getByText('Ubah rencana produksi').waitFor({ state: 'visible', timeout: 5000 });
      },
    },
    {
      name: 'drawer-kalender-hari',
      route: '/produksi',
      run: async (activePage) => {
        await activePage.getByRole('button', { name: /Lihat 2026-12-16/ }).click();
        await activePage.getByText('Kegiatan 16 Des').waitFor({ state: 'visible', timeout: 5000 });
      },
    },
    {
      name: 'dialog-alasan',
      route: '/pesanan',
      run: async (activePage) => {
        await activePage.getByRole('button', { name: 'Lihat nota' }).first().click();
        await activePage.getByRole('button', { name: 'Batalkan nota' }).click();
        await activePage.getByText('Alasan wajib diisi.').waitFor({ state: 'visible', timeout: 5000 });
      },
    },
  ];

  for (const item of interactiveList) {
    if (!shouldIncludeScenario(item.name, scenarioFilter)) continue;
    await runInteractiveState(page, baseUrl, item.route, item.run, item.name, contextInfo);
  }
}

async function runSelfCheck(entries, unmockedEndpoints, captureErrors) {
  const failures = [];
  if (unmockedEndpoints.size > 0) {
    failures.push(`Unmocked API leakage terdeteksi: ${Array.from(unmockedEndpoints).join(', ')}`);
  }
  for (const entry of entries) {
    const filePath = join(ROOT_DIR, entry.actualPng);
    if (!existsSync(filePath)) {
      failures.push(`File screenshot tidak ditemukan: ${entry.actualPng}`);
      continue;
    }
    const fileStats = await stat(filePath);
    if (fileStats.size === 0) {
      failures.push(`File screenshot kosong: ${entry.actualPng}`);
    }
    if (entry.hasData && entry.fixtureHitCount <= 0) {
      failures.push(`Fixture hit count 0 untuk route berdata: ${entry.state} (${entry.viewport.width}px ${entry.theme})`);
    }
  }
  console.log('\n=== Ringkasan Self-Check Visual Harness ===');
  console.log(`Total tangkapan berhasil : ${entries.length}`);
  console.log(`Total galat interaktif   : ${captureErrors.length}`);
  console.log(`Endpoint tidak termock   : ${unmockedEndpoints.size}`);
  if (captureErrors.length > 0) {
    console.log('\nGalat state interaktif:');
    for (const err of captureErrors) {
      console.log(`- [${err.state} ${err.width}px ${err.theme}] ${err.message}`);
    }
  }
  if (failures.length > 0) {
    console.error('\nSelf-check GAGAL:');
    for (const reason of failures) console.error(`- ${reason}`);
    process.exitCode = 1;
    return;
  }
  console.log('Self-check LULUS: semua PNG non-kosong, fixture terpakai, dan nol kebocoran API.');
}

const LONG_AI_ANSWER = [
  'Rempah Pagi perlu dibuat segera sebanyak 2.500 sachet.',
  'Stok fisik di rak saat hitung terakhir (14 Des) tinggal 800 sachet, sedangkan laju pesanan diperkirakan ±150 sachet/hari (cukup sekitar 5 hari).',
  'Target aman dihitung dari 150 × (15 + 4) × 1,10 = 3.135 sachet. Dikurangi isi gudang 800 menghasilkan kebutuhan 2.335, lalu dibulatkan ke kelipatan 500 menjadi 2.500 sachet.',
  'Jadwal paling lambat mulai produksi adalah 17 Des agar stok tidak habis sebelum batch selesai dikemas.',
].join('\n\n');

const PROPOSAL_AI_RESPONSE = {
  id: 'ai-proposal-1',
  intent: 'data_produksi',
  skor: 0.96,
  status: 'ok',
  jawaban: 'Saya siapkan usulan rencana produksi Rempah Pagi sebanyak 2.500 sachet. Periksa jadwal dan bahan sebelum menyimpan.',
  sumber: ['saran-produksi', 'pengaturan'],
  usulan: { jenis: 'hitung_produksi', produkId: 'AL', jumlah: 2500, unit: 'pcs' },
};

function buildSuiteOverrides(suiteName) {
  if (suiteName === 'task-5-final-recheck') {
    const serverError = () => ({ status: 503, body: { error: { message: 'Layanan laporan sedang tidak tersedia.' } } });
    return [
      {
        fixtureName: 'ramai',
        overrides: {
          getLaporanRingkasan: serverError,
          getLaporanProdukTeratas: serverError,
          getLaporanRitmeProduksi: serverError,
          getLaporanPolaPemesan: serverError,
        },
        states: [
          {
            name: 'laporan-error-503',
            route: '/laporan',
            run: async (activePage) => {
              await activePage.getByRole('alert').first().waitFor({ state: 'visible', timeout: 10000 });
            },
          },
        ],
      },
      {
        fixtureName: 'kosong',
        overrides: {},
        states: [
          {
            name: 'pengaturan-daftar-kosong',
            route: '/pengaturan?tab=daftar',
            run: async (activePage) => {
              await activePage.getByText('Belum ada pemesan').first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
              await activePage.waitForLoadState('networkidle');
            },
          },
          {
            name: 'pengaturan-resep-kosong',
            route: '/pengaturan?tab=resep',
            run: async (activePage) => {
              await activePage.waitForLoadState('networkidle');
            },
          },
        ],
      },
    ];
  }
  if (suiteName === 'task-3-sisa') {
    return [
      {
        fixtureName: 'ramai',
        overrides: {},
        states: [
          {
            name: 'pesanan-filter-aktif',
            route: '/pesanan',
            run: async (activePage) => {
              await activePage.getByRole('button', { name: /Saring/ }).click();
              const dialog = activePage.getByRole('dialog');
              await dialog.getByLabel('Kirim').selectOption('baru');
              await dialog.getByLabel('Bayar').selectOption('belum-lunas');
              await dialog.getByRole('button', { name: 'Terapkan' }).click();
              await activePage.locator('.order-filter-chips').waitFor({ state: 'visible', timeout: 5000 });
              await activePage.waitForLoadState('networkidle');
            },
          },
          {
            name: 'pesanan-halaman-2',
            route: '/pesanan',
            run: async (activePage) => {
              await activePage.getByRole('button', { name: 'Berikutnya' }).click();
              await activePage.getByText(/21–\d+ dari 25 nota/).waitFor({ state: 'visible', timeout: 5000 });
              await activePage.waitForLoadState('networkidle');
            },
          },
          {
            name: 'pesanan-form-bayar',
            route: '/pesanan',
            run: async (activePage) => {
              await activePage.getByRole('button', { name: 'Catat bayar' }).first().click();
              await activePage.getByLabel('Nominal diterima').waitFor({ state: 'visible', timeout: 5000 });
            },
          },
        ],
      },
    ];
  }
  if (suiteName === 'task-6-ai') {
    return [
      {
        fixtureName: 'ramai',
        overrides: {},
        states: [
          {
            name: 'ai-empty',
            route: '/',
            run: async (activePage) => {
              await activePage.getByRole('button', { name: 'Tanya AI' }).click();
              await activePage.locator('.tanya-ai-panel').waitFor({ state: 'visible', timeout: 5000 });
            },
          },
          {
            name: 'ai-history',
            route: '/',
            run: async (activePage) => {
              await activePage.getByRole('button', { name: 'Tanya AI' }).click();
              await activePage.locator('.tanya-ai-panel').getByRole('button', { name: 'Riwayat' }).click();
              await activePage.getByText('Kenapa Rempah Pagi harus dibuat?').waitFor({ state: 'visible', timeout: 5000 });
            },
          },
        ],
      },
      {
        fixtureName: 'ramai',
        overrides: {
          postAiTanya: () => ({
            status: 200,
            body: {
              data: {
                id: 'ai-long-1',
                intent: 'data_produksi',
                skor: 0.94,
                status: 'ok',
                jawaban: LONG_AI_ANSWER,
                sumber: ['saran-produksi', 'pengaturan', 'perkiraan'],
              },
            },
          }),
        },
        states: [
          {
            name: 'ai-long-source',
            route: '/',
            run: async (activePage) => {
              await activePage.getByRole('button', { name: 'Tanya AI' }).click();
              const panel = activePage.locator('.tanya-ai-panel');
              await panel.getByRole('textbox', { name: 'Tanya AI' }).fill('Jelaskan lengkap kenapa Rempah Pagi perlu segera dibuat');
              await panel.getByRole('button', { name: 'Kirim' }).click();
              await panel.getByText(/kelipatan 500 menjadi 2\.500 sachet/).waitFor({ state: 'visible', timeout: 5000 });
            },
          },
        ],
      },
      {
        fixtureName: 'ramai',
        overrides: {
          postAiTanya: () => ({
            status: 200,
            body: {
              data: {
                id: 'ai-clarify-1',
                intent: null,
                skor: 0.5,
                status: 'tanya_balik',
                jawaban: 'Maksudnya pertanyaan tentang yang mana?',
                pilihan: ['data_produksi', 'data_perkiraan'],
                sumber: [],
              },
            },
          }),
        },
        states: [
          {
            name: 'ai-clarify',
            route: '/',
            run: async (activePage) => {
              await activePage.getByRole('button', { name: 'Tanya AI' }).click();
              const panel = activePage.locator('.tanya-ai-panel');
              await panel.getByRole('textbox', { name: 'Tanya AI' }).fill('Bagaimana kondisi Rempah Pagi?');
              await panel.getByRole('button', { name: 'Kirim' }).click();
              await panel.locator('.ai-clarify').waitFor({ state: 'visible', timeout: 5000 });
            },
          },
        ],
      },
      {
        fixtureName: 'ramai',
        overrides: {
          postAiTanya: () => ({
            status: 503,
            body: { error: { message: 'Layanan Tanya AI sedang sibuk. Coba beberapa saat lagi.' } },
          }),
        },
        states: [
          {
            name: 'ai-error-retry',
            route: '/',
            run: async (activePage) => {
              await activePage.getByRole('button', { name: 'Tanya AI' }).click();
              const panel = activePage.locator('.tanya-ai-panel');
              await panel.getByRole('textbox', { name: 'Tanya AI' }).fill('Racikan mana yang perlu dibuat?');
              await panel.getByRole('button', { name: 'Kirim' }).click();
              await panel.getByRole('button', { name: 'Coba lagi' }).waitFor({ state: 'visible', timeout: 5000 });
            },
          },
        ],
      },
    ];
  }
  if (suiteName === 'task-7') {
    const openProposalDrawer = async (activePage) => {
      await activePage.getByRole('button', { name: 'Tanya AI' }).click();
      const panel = activePage.locator('.tanya-ai-panel');
      await panel.getByRole('textbox', { name: 'Tanya AI' }).fill('Buatkan rencana produksi Rempah Pagi 2500 sachet');
      await panel.getByRole('button', { name: 'Kirim' }).click();
      await panel.getByRole('button', { name: 'Tinjau rencana' }).click();
      const drawer = activePage.getByRole('dialog', { name: 'Tinjau rencana produksi' });
      await drawer.getByText(/Mulai:/).waitFor({ state: 'visible', timeout: 10000 });
      return drawer;
    };
    return [
      {
        fixtureName: 'ramai',
        overrides: { postAiTanya: () => ({ status: 200, body: { data: PROPOSAL_AI_RESPONSE } }) },
        states: [
          {
            name: 'ai-produksi-review',
            route: '/',
            run: async (activePage) => {
              await openProposalDrawer(activePage);
            },
          },
          {
            name: 'ai-produksi-edit-pending',
            route: '/',
            run: async (activePage) => {
              const drawer = await openProposalDrawer(activePage);
              await drawer.getByRole('button', { name: 'Ubah' }).click();
              await drawer.getByLabel('Jumlah sachet').fill('3000');
              await drawer.getByText('Draft diubah. Tekan Hitung ulang sebelum menyimpan rencana.').waitFor({ state: 'visible', timeout: 5000 });
            },
          },
          {
            name: 'ai-produksi-saved',
            route: '/',
            run: async (activePage) => {
              const drawer = await openProposalDrawer(activePage);
              await drawer.getByRole('button', { name: 'Simpan rencana' }).click();
              await drawer.getByText('PR-2612-88').waitFor({ state: 'visible', timeout: 5000 });
            },
          },
        ],
      },
      {
        fixtureName: 'ramai',
        overrides: {
          postAiTanya: () => ({ status: 200, body: { data: PROPOSAL_AI_RESPONSE } }),
          postProduksi: () => ({ status: 500, body: { error: { message: 'Gagal menyimpan rencana. Coba lagi.' } } }),
        },
        states: [
          {
            name: 'ai-produksi-error',
            route: '/',
            run: async (activePage) => {
              const drawer = await openProposalDrawer(activePage);
              await drawer.getByRole('button', { name: 'Simpan rencana' }).click();
              await drawer.getByRole('alert').waitFor({ state: 'visible', timeout: 5000 });
            },
          },
        ],
      },
    ];
  }
  return null;
}

async function runCustomSuite(browser, baseUrl, details) {
  const { suiteName, widths, themes, outputDir, scenarioFilter, entries, captureErrors, unmockedEndpoints } = details;
  const groups = buildSuiteOverrides(suiteName);
  const browserName = browser.browserType().name();
  const browserVersion = browser.version();

  for (const width of widths) {
    for (const theme of themes) {
      for (const group of groups) {
        const tracker = { totalHits: 0, byPath: {}, unmocked: unmockedEndpoints };
        const context = await createConfiguredContext(browser, width, theme, group.fixtureName, tracker, group.overrides);
        const page = await preparePage(context);
        const contextInfo = { outputDir, width, theme, browserName, browserVersion, fixtureName: group.fixtureName, tracker, entries, captureErrors };
        for (const item of group.states) {
          if (!shouldIncludeScenario(item.name, scenarioFilter)) continue;
          await runInteractiveState(page, baseUrl, item.route, item.run, item.name, contextInfo);
        }
        await context.close();
      }
    }
  }
}

async function main() {
  const outputRel = process.env.VISUAL_OUTPUT_DIR || DEFAULT_OUTPUT_DIR;
  const outputDir = join(ROOT_DIR, outputRel);
  const baseUrlEnv = process.env.VISUAL_BASE_URL;
  const visualPort = Number(process.env.VISUAL_PORT || DEFAULT_VISUAL_PORT);
  const baseUrl = baseUrlEnv || `http://127.0.0.1:${visualPort}`;
  const suiteName = process.env.VISUAL_SUITE || '';
  const widths = parseWidthsEnv(process.env.VISUAL_WIDTH);
  const themes = parseListEnv(process.env.VISUAL_THEME, ['light', 'dark']);
  const scenarioFilter = process.env.VISUAL_SCENARIOS ? parseListEnv(process.env.VISUAL_SCENARIOS, null) : null;
  const fixtureMode = process.env.VISUAL_FIXTURE || 'ramai';
  const shouldWriteManifest = process.env.VISUAL_WRITE_MANIFEST !== 'false' && !suiteName;

  await mkdir(outputDir, { recursive: true });
  const viteChild = baseUrlEnv ? null : spawnIsolatedVite(visualPort);
  const browser = await chromium.launch();
  const entries = [];
  const captureErrors = [];
  const unmockedEndpoints = new Set();

  try {
    await waitForServerReady(baseUrl);
    if (suiteName) {
      await runCustomSuite(browser, baseUrl, {
        suiteName,
        widths,
        themes,
        outputDir,
        scenarioFilter,
        entries,
        captureErrors,
        unmockedEndpoints,
      });
      await runSelfCheck(entries, unmockedEndpoints, captureErrors);
      if (captureErrors.length > 0) process.exitCode = 1;
      return;
    }

    const browserName = browser.browserType().name();
    const browserVersion = browser.version();

    for (const width of widths) {
      for (const theme of themes) {
        const tracker = { totalHits: 0, byPath: {}, unmocked: unmockedEndpoints };
        const context = await createConfiguredContext(browser, width, theme, fixtureMode, tracker);
        const page = await preparePage(context);
        const contextInfo = { outputDir, width, theme, browserName, browserVersion, fixtureName: fixtureMode, tracker, entries, captureErrors };

        await captureStaticRoutesForContext(page, baseUrl, STATIC_ROUTES, scenarioFilter, contextInfo);
        if (fixtureMode === 'ramai') {
          await captureInteractiveStatesForContext(page, baseUrl, scenarioFilter, contextInfo);
        }
        await context.close();
      }
    }

    if (fixtureMode === 'ramai' && (!scenarioFilter || KOSONG_ROUTES.some((item) => scenarioFilter.includes(item.name)))) {
      for (const width of widths) {
        for (const theme of themes) {
          const tracker = { totalHits: 0, byPath: {}, unmocked: unmockedEndpoints };
          const context = await createConfiguredContext(browser, width, theme, 'kosong', tracker);
          const page = await preparePage(context);
          const contextInfo = { outputDir, width, theme, browserName, browserVersion, fixtureName: 'kosong', tracker, entries, captureErrors };
          await captureStaticRoutesForContext(page, baseUrl, KOSONG_ROUTES, scenarioFilter, contextInfo);
          await context.close();
        }
      }
    }

    if (fixtureMode === 'ramai' && !widths.includes(TABLET_WIDTH_PX) && shouldIncludeScenario('ai-open', scenarioFilter)) {
      for (const theme of themes) {
        const tracker = { totalHits: 0, byPath: {}, unmocked: unmockedEndpoints };
        const context = await createConfiguredContext(browser, TABLET_WIDTH_PX, theme, 'ramai', tracker);
        const page = await preparePage(context);
        const contextInfo = { outputDir, width: TABLET_WIDTH_PX, theme, browserName, browserVersion, fixtureName: 'ramai', tracker, entries, captureErrors };
        await runInteractiveState(page, baseUrl, '/', async (activePage) => {
          await activePage.getByRole('button', { name: 'Tanya AI' }).click();
        }, 'ai-open', contextInfo);
        await context.close();
      }
    }

    const manifest = {
      generatedAt: new Date().toISOString(),
      fixedTime: FIXED_TIME_WIB_LABEL,
      locale: LOCALE_ID,
      timezone: TIMEZONE_JAKARTA,
      auditNote: 'Data mockup dan aplikasi pada docs/revisi-visual/evidence/audit-2026-12-20/ tidak identik.',
      captures: entries,
      captureErrors,
    };
    if (shouldWriteManifest) {
      await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    }
    await runSelfCheck(entries, unmockedEndpoints, captureErrors);
  } finally {
    await browser.close();
    if (viteChild?.pid) {
      try {
        process.kill(-viteChild.pid, 'SIGTERM');
      } catch {
        // Proses anak sudah berhenti.
      }
    }
  }
}

await main();
