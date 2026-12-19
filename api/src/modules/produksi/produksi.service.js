import { withTransaction } from '../../shared/db.js';
import { recordCatatan } from '../../shared/catatanWriter.js';
import { conflict, notFound } from '../../shared/httpError.js';
import { lockPermintaan, savePermintaan } from '../../shared/permintaanIdempoten.repo.js';
import { calculateRencana } from '../../shared/rencanaProduksi.js';
import { validatePlan } from '../../shared/hitung.validate.js';
import { findInputs, findProduksi, insertProduksi, lockProduksi, nextKode, updateProduksi } from './produksi.repo.js';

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
