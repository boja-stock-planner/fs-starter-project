import { withTransaction } from '../../shared/db.js';
import { refreshForecast } from '../../shared/forecastRefresh.js';
import { readUnggahan } from './unggah.file.js';
import { validateRows } from './unggah.rules.js';
import {
  findMaster,
  insertUnggahan,
  insertPesanan,
  insertBaris,
  findPesananAndLock,
  findPesanan,
  findBaris,
  updateUnggahan,
} from './unggah.repo.js';

function groupPesanan(rows) {
  const groups = new Map();
  for (const row of rows) {
    const group = groups.get(row.no) || [];
    group.push(row);
    groups.set(row.no, group);
  }
  return groups;
}
function recordConflict(parsed, rows) {
  for (const row of rows)
    parsed.galat.push({ baris: row.baris, pesan: 'Nomor nota sudah dipakai untuk data lain.' });
}
function isDifferentBaris(existing, row) {
  return existing.qty !== row.qty || existing.unit !== row.unit || existing.harga !== row.harga;
}
async function previewExistingRows(db, { pesanan, rows, parsed }) {
  if (pesanan.pemesanId !== rows[0].pemesanId || pesanan.tanggal !== rows[0].tanggal) {
    recordConflict(parsed, rows);
    return;
  }
  for (const row of rows) {
    const existing = await findBaris(db, pesanan.id, row.produkId);
    if (existing && isDifferentBaris(existing, row)) recordConflict(parsed, [row]);
  }
}
async function previewUnggahan(db, parsed) {
  const awalGalat = parsed.galat.length;
  let notaBaru = 0,
    notaSudahAda = 0;
  for (const rows of groupPesanan(parsed.valid).values()) {
    const pesanan = await findPesanan(db, rows[0].no);
    if (!pesanan) notaBaru += 1;
    else {
      notaSudahAda += 1;
      await previewExistingRows(db, { pesanan, rows, parsed });
    }
  }
  return {
    unggahanId: null,
    notaBaru,
    notaSudahAda,
    barisOk: parsed.valid.length - (parsed.galat.length - awalGalat),
  };
}
async function saveExistingRows(tx, { pesanan, rows, parsed }) {
  if (pesanan.pemesanId !== rows[0].pemesanId || pesanan.tanggal !== rows[0].tanggal) {
    recordConflict(parsed, rows);
    return;
  }
  for (const row of rows) {
    const existing = await findBaris(tx, pesanan.id, row.produkId);
    if (!existing) await insertBaris(tx, pesanan.id, row);
    else if (isDifferentBaris(existing, row)) recordConflict(parsed, [row]);
  }
}
async function savePesanan(tx, { rows, unggahanId, parsed }) {
  const pesananId = await insertPesanan(tx, rows[0], unggahanId);
  if (pesananId) {
    for (const row of rows) await insertBaris(tx, pesananId, row);
    return true;
  }
  const pesanan = await findPesananAndLock(tx, rows[0].no);
  await saveExistingRows(tx, { pesanan, rows, parsed });
  return false;
}
async function saveUnggahan(db, file, parsed) {
  return withTransaction(db, async (tx) => {
    const unggahanId = await insertUnggahan(tx, {
      namaFile: file.originalname,
      jumlah: parsed.valid.length,
      galat: parsed.galat,
    });
    const awalGalat = parsed.galat.length;
    let notaBaru = 0,
      notaSudahAda = 0;
    for (const rows of groupPesanan(parsed.valid).values()) {
      const isNew = await savePesanan(tx, { rows, unggahanId, parsed });
      if (isNew) notaBaru += 1;
      else notaSudahAda += 1;
    }
    const barisOk = parsed.valid.length - (parsed.galat.length - awalGalat);
    await updateUnggahan(tx, { unggahanId, jumlah: barisOk, galat: parsed.galat });
    return { unggahanId, notaBaru, notaSudahAda, barisOk };
  });
}
async function updatePerkiraan(db, mlClient, logger) {
  try {
    const run = await refreshForecast(db, mlClient);
    return { status: 'selesai', runId: run.runId };
  } catch (error) {
    logger?.logError('forecast_refresh_failed', error);
    return { status: 'gagal' };
  }
}
export async function importUnggahan(db, { file, mode, mlClient, logger }) {
  const spreadsheet = await readUnggahan(file);
  const { pemesans, produks } = await findMaster(db);
  const parsed = validateRows(spreadsheet, pemesans, produks);
  const saved =
    mode === 'pratinjau' ? await previewUnggahan(db, parsed) : await saveUnggahan(db, file, parsed);
  const perkiraan =
    mode === 'pratinjau'
      ? { status: 'belum_diperbarui' }
      : await updatePerkiraan(db, mlClient, logger);
  const dates = parsed.valid.map((row) => row.tanggal).sort();
  return {
    ...saved,
    namaFile: file.originalname,
    sheet: spreadsheet.sheet,
    rentang: { dari: dates[0], sampai: dates[dates.length - 1] },
    barisDilewati: parsed.galat.length,
    produkTakDikenal: parsed.produkTakDikenal,
    peringatan: parsed.galat,
    perkiraan,
  };
}
