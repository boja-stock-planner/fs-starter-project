import { withTransaction } from '../../shared/db.js';
import { recordCatatan } from '../../shared/catatanWriter.js';
import { conflict, notFound, validationError } from '../../shared/httpError.js';
import { lockProdukStok } from '../../shared/stockLock.repo.js';
import { lockPermintaan, savePermintaan } from '../../shared/permintaanIdempoten.repo.js';
import { calculateRencana } from '../../shared/rencanaProduksi.js';
import { validatePlan } from '../../shared/hitung.validate.js';
import { findInputs, findProduksi, insertProduksi, lockProduksi, nextKode, updateProduksi, updateStatusProduksi, finishProduksi, insertCatatanProduksi } from './produksi.repo.js';

async function calculateSelesai(db, produksi) {
  const inputs = await findInputs(db, produksi.baris.map((row) => row.produkId));
  const sachet = produksi.baris.filter((row) => inputs.productMap.get(row.produkId)?.jenis !== 'kiloan').map((row) => ({ produkId: row.produkId, qty: row.rencana }));
  const kiloan = produksi.baris.filter((row) => inputs.productMap.get(row.produkId)?.jenis === 'kiloan').map((row) => ({ produkId: row.produkId, ['kg']: row.rencana }));
  const request = { sachet, kiloan };
  validatePlan(request, inputs);
  return calculateRencana(request, inputs, produksi.mulai).jadwal.selesai;
}
export async function createProduksi(pool, request, identitas) {
  return withTransaction(pool, async (db) => {
    const sebelumnya = await lockPermintaan(db, identitas.akunId, identitas.kunci);
    if (sebelumnya) {
      if (sebelumnya.endpoint !== '/produksi') throw conflict('Kunci permintaan sudah digunakan.');
      return sebelumnya.respons;
    }
    const selesai = await calculateSelesai(db, request);
    const kode = await nextKode(db, request.mulai);
    const id = await insertProduksi(db, { ...request, kode, selesai });
    const respons = { id, kode, selesai, status: 'direncanakan' };
    await savePermintaan(db, { ...identitas, endpoint: '/produksi', respons });
    return respons;
  });
}
export async function changeProduksi(pool, { id, request, oleh }) {
  return withTransaction(pool, async (db) => {
    if (!await lockProduksi(db, id)) throw notFound('Produksi tidak ditemukan.');
    const sebelum = await findProduksi(db, id);
    if (sebelum.status !== 'direncanakan') throw conflict('Rencana produksi tidak bisa diubah.');
    const selesai = await calculateSelesai(db, request);
    await updateProduksi(db, { ...request, id, selesai });
    const sesudah = await findProduksi(db, id);
    const catatanId = await recordCatatan(db, { bagian: 'Produksi', aksi: 'Rencana produksi diubah', objekId: id, sebelum, sesudah, alasan: request.alasan, oleh });
    return { data: sesudah, meta: { catatanId: Number(catatanId) } };
  });
}
async function readLockedProduksi(db, id) {
  if (!await lockProduksi(db, id)) throw notFound('Produksi tidak ditemukan.');
  return findProduksi(db, id);
}
export async function startProduksi(pool, id) {
  return withTransaction(pool, async (db) => {
    const produksi = await readLockedProduksi(db, id);
    if (produksi.status === 'selesai') throw conflict('Produksi sudah selesai.');
    if (produksi.status !== 'direncanakan') throw conflict('Produksi tidak bisa dimulai.');
    await updateStatusProduksi(db, id, 'dibuat');
    return { status: 'dibuat' };
  });
}
function validateJadi(produksi, jadi) {
  if (produksi.baris.length !== jadi.length || jadi.some((row) => !produksi.baris.some((baris) => baris.produkId === row.produkId))) throw validationError({ jadi: 'Periksa isian.' });
  const index = jadi.findIndex((row) => row.jadi < produksi.baris.find((baris) => baris.produkId === row.produkId).rencana && !row.alasan);
  if (index === -1) return;
  const row = jadi[index];
  const rencana = produksi.baris.find((baris) => baris.produkId === row.produkId).rencana;
  const error = validationError({ [`jadi[${index}].alasan`]: `Wajib karena ${row.jadi} < ${new Intl.NumberFormat('id-ID').format(rencana)}` });
  error.message = 'Jumlah jadi lebih kecil dari rencana, alasan wajib diisi.';
  throw error;
}
export async function completeProduksi(pool, { id, jadi, oleh }) {
  return withTransaction(pool, async (db) => {
    const sebelum = await readLockedProduksi(db, id);
    if (sebelum.status !== 'dibuat') throw conflict('Produksi tidak bisa diselesaikan.');
    validateJadi(sebelum, jadi);
    await lockProdukStok(db, jadi.map((row) => row.produkId));
    await finishProduksi(db, id, jadi);
    const alasan = jadi.filter((row) => row.alasan).map((row) => `${row.produkId}: ${row.alasan}`).join('; ');
    if (alasan) await recordCatatan(db, { bagian: 'Produksi', aksi: 'Hasil produksi dikoreksi', objekId: id, sebelum, sesudah: await findProduksi(db, id), alasan, oleh });
    return { status: 'selesai', tambahGudang: Object.fromEntries(jadi.map((row) => [row.produkId, row.jadi])) };
  });
}
export async function cancelProduksi(pool, { id, alasan, oleh }) {
  return withTransaction(pool, async (db) => {
    const sebelum = await readLockedProduksi(db, id);
    if (!['direncanakan', 'dibuat'].includes(sebelum.status)) throw conflict('Produksi tidak bisa dibatalkan.');
    await updateStatusProduksi(db, id, 'batal');
    await recordCatatan(db, { bagian: 'Produksi', aksi: 'Produksi dibatalkan', objekId: id, sebelum, sesudah: await findProduksi(db, id), alasan, oleh });
    return { status: 'batal' };
  });
}
export async function addCatatanProduksi(pool, { id, teks, oleh }) {
  return withTransaction(pool, async (db) => {
    await readLockedProduksi(db, id);
    return insertCatatanProduksi(db, { id, teks, oleh });
  });
}
