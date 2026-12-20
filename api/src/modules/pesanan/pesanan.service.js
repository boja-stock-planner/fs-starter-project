import { withTransaction } from '../../shared/db.js';
import { lockProdukStok } from '../../shared/stockLock.repo.js';
import { conflict, notFound, validationError } from '../../shared/httpError.js';
import { lockPermintaan, savePermintaan } from '../../shared/permintaanIdempoten.repo.js';
import { calculateStatusBayar } from '../../shared/statusBayar.js';
import { recordCatatan } from '../../shared/catatanWriter.js';
import { PERSEN_PENUH, calculateSaranPesanan } from './pesanan.rules.js';
import { findPemesan, findPesanan, findProduk, insertPesanan, nextNomor, lockPesanan, replaceBaris, cancelPesanan, findStokPesanan, markDikirim, insertPembayaran, updateStatusBayar, findSaranPesanan, calculateHargaPesanan } from './pesanan.repo.js';

export async function readPesanan(db, id) {
  const pesanan = await findPesanan(db, id);
  if (!pesanan) throw notFound('Nota tidak ditemukan.');
  return pesanan;
}
async function prepareBaris(db, request) {
  if (!await findPemesan(db, request.pemesanId)) throw validationError({ pemesanId: 'Pilih pemesan' });
  const produk = await findProduk(db, request.baris.map((baris) => baris.produkId));
  if (produk.length !== request.baris.length) throw validationError({ baris: 'Periksa isian.' });
  const baris = request.baris.map((row) => {
    const barang = produk.find((entry) => entry.id === row.produkId);
    return { ...row, harga: barang.harga, unit: barang.jenis === 'sachet' ? 'pcs' : 'kg' };
  });
  if (baris.some((row) => row.unit === 'pcs' && !Number.isInteger(row.qty))) throw validationError({ baris: 'Periksa isian.' });
  return { produk, baris };
}
async function calculatePesanan(db, request, baris) {
  const harga = await calculateHargaPesanan(db, { baris, diskon: request.diskon ?? { nilai: 0, satuan: 'rp' }, ongkir: request.ongkir ?? 0 });
  if (harga.diskon > harga.subtotal) throw validationError({ diskon: 'Periksa isian.' });
  return harga;
}
function checkStok(baris, produk) {
  return baris.map((row) => {
    const isi = produk.find((entry) => entry.id === row.produkId).isi;
    const cukup = isi == null ? false : isi >= row.qty;
    return { produkId: row.produkId, isi, cukup, ...(isi != null && !cukup ? { kurang: row.qty - isi } : {}) };
  });
}
async function createNota(db, request) {
  const { produk, baris } = await prepareBaris(db, request);
  const harga = await calculatePesanan(db, request, baris);
  const nomor = await nextNomor(db);
  const id = await insertPesanan(db, { ...request, 'no': nomor, baris, ...harga, statusBayar: calculateStatusBayar(0, harga.total), kurir: request.kurir ?? '', catatan: request.catatan ?? '' });
  return { id, 'no': nomor, ...harga, cekStok: checkStok(baris, produk) };
}
export async function createPesanan(pool, request, identitas) {
  return withTransaction(pool, async (db) => {
    const sebelumnya = await lockPermintaan(db, identitas.akunId, identitas.kunci);
    if (sebelumnya) {
      if (sebelumnya.endpoint !== '/pesanan') throw conflict('Kunci permintaan sudah digunakan.');
      return sebelumnya.respons;
    }
    const respons = await createNota(db, request);
    await savePermintaan(db, { ...identitas, endpoint: '/pesanan', respons });
    return respons;
  });
}

async function readLockedPesanan(db, id) {
  if (!await lockPesanan(db, id)) throw notFound('Nota tidak ditemukan.');
  const pesanan = await readPesanan(db, id);
  if (pesanan.statusKirim === 'batal') throw conflict('Nota yang sudah dibatalkan tidak bisa diubah.');
  return pesanan;
}
async function auditPesanan(db, { sebelum, sesudah, alasan, oleh, aksi }) {
  return recordCatatan(db, { bagian: 'Pesanan', aksi, objekId: sebelum.id, sebelum, sesudah, alasan, oleh });
}
export async function correctPesanan(pool, { id, request, oleh }) {
  return withTransaction(pool, async (db) => {
    const sebelum = await readLockedPesanan(db, id);
    if (sebelum.statusKirim === 'dikirim') throw conflict('Nota yang sudah dikirim tidak bisa dikoreksi jumlahnya. Batalkan lalu buat ulang.');
    const { baris } = await prepareBaris(db, { pemesanId: sebelum.pemesan.id, baris: request.baris });
    const diperbaiki = baris.map((row) => ({ ...row, harga: sebelum.baris.find((lama) => lama.produkId === row.produkId)?.harga ?? row.harga }));
    const harga = await calculateHargaPesanan(db, { baris: diperbaiki, diskon: { nilai: sebelum.diskon, satuan: 'rp' }, ongkir: sebelum.ongkir });
    const dibayar = sebelum.pembayaran.reduce((jumlah, row) => jumlah + row.nominal, 0);
    if (harga.diskon > harga.subtotal || harga.total < dibayar) throw validationError({ baris: 'Total nota lebih kecil dari diskon atau pembayaran.' });
    await replaceBaris(db, { id, baris: diperbaiki, statusBayar: calculateStatusBayar(dibayar, harga.total) });
    const sesudah = await readPesanan(db, id);
    const catatanId = await auditPesanan(db, { sebelum, sesudah, alasan: request.alasan, oleh, aksi: 'Pesanan dikoreksi' });
    return { data: sesudah, meta: { catatanId: Number(catatanId) } };
  });
}
export async function cancelNota(pool, { id, alasan, oleh }) {
  return withTransaction(pool, async (db) => {
    const sebelum = await readLockedPesanan(db, id);
    if (sebelum.statusKirim === 'dikirim') throw conflict('Nota yang sudah dikirim tidak bisa dibatalkan.');
    await cancelPesanan(db, id);
    const sesudah = await readPesanan(db, id);
    const catatanId = await auditPesanan(db, { sebelum, sesudah, alasan, oleh, aksi: 'Pesanan dibatalkan' });
    return { data: sesudah, meta: { catatanId: Number(catatanId) } };
  });
}

export async function sendPesanan(pool, id) {
  return withTransaction(pool, async (db) => {
    const pesanan = await readLockedPesanan(db, id);
    if (pesanan.statusKirim !== 'baru') throw conflict('Nota sudah dikirim.');
    await lockProdukStok(db, pesanan.baris.filter((row) => row.unit === 'pcs').map((row) => row.produkId));
    const stok = await findStokPesanan(db, id);
    const kurang = stok.filter((row) => row.isi == null || row.isi < row.butuh).map((row) => ({ ...row, kurang: row.butuh - (row.isi ?? 0) }));
    if (kurang.length) throw conflict('Isi gudang tidak cukup untuk mengirim nota ini.', { kurang });
    await markDikirim(db, id);
    return { statusKirim: 'dikirim' };
  });
}
function buildPaymentSnapshot(request) {
  return { tanggal: request.tanggal, nominal: request.nominal, cara: request.cara.trim() };
}
function isSamePaymentRequest(tersimpan, sekarang) {
  if (!tersimpan) return false;
  return tersimpan.tanggal === sekarang.tanggal && tersimpan.nominal === sekarang.nominal && tersimpan.cara === sekarang.cara;
}
function replayPembayaran(sebelumnya, endpoint, snapshot) {
  if (sebelumnya.endpoint !== endpoint) throw conflict('Kunci permintaan sudah digunakan.');
  if (!isSamePaymentRequest(sebelumnya.respons?.permintaan, snapshot)) throw conflict('Kunci pembayaran sudah dipakai untuk data pembayaran berbeda.');
  return sebelumnya.respons.respons;
}
async function recordPembayaran(db, { id, request }) {
  const pesanan = await readLockedPesanan(db, id);
  const dibayar = pesanan.pembayaran.reduce((jumlah, row) => jumlah + row.nominal, 0);
  const sisa = pesanan.total - dibayar;
  if (request.nominal > sisa) {
    const error = validationError({ nominal: `Maks ${sisa}` });
    error.message = `Nominal melebihi sisa tagihan (Rp ${new Intl.NumberFormat('id-ID').format(sisa)}).`;
    throw error;
  }
  await insertPembayaran(db, { id, ...request });
  const jumlahBayar = dibayar + request.nominal;
  const statusBayar = calculateStatusBayar(jumlahBayar, pesanan.total);
  await updateStatusBayar(db, id, statusBayar);
  return { dibayar: jumlahBayar, sisa: pesanan.total - jumlahBayar, statusBayar };
}
export async function addPembayaran(pool, { id, request, identitas = null }) {
  return withTransaction(pool, async (db) => {
    if (!identitas) return recordPembayaran(db, { id, request });
    const endpoint = `/pesanan/${id}/pembayaran`;
    const snapshot = buildPaymentSnapshot(request);
    const sebelumnya = await lockPermintaan(db, identitas.akunId, identitas.kunci);
    if (sebelumnya) return replayPembayaran(sebelumnya, endpoint, snapshot);
    const respons = await recordPembayaran(db, { id, request });
    await savePermintaan(db, { ...identitas, endpoint, respons: { permintaan: snapshot, respons } });
    return respons;
  });
}
export async function readSaranPesanan(db, pemesanId) {
  if (!await findPemesan(db, pemesanId)) throw notFound('Pemesan tidak ditemukan.');
  const nota = await findSaranPesanan(db, pemesanId);
  if (!nota.length) return { dasar: 'Pemesan belum memiliki riwayat nota.', baris: [] };
  return { dasar: `rata-rata ${nota.length} nota terakhir`, baris: calculateSaranPesanan(nota), notaTerakhir: { 'no': nota[0].no, tanggal: nota[0].tanggal } };
}
