import { withTransaction } from '../../shared/db.js';
import { conflict, notFound, validationError } from '../../shared/httpError.js';
import { PERSEN_PENUH } from './pesanan.rules.js';
import { findPemesan, findPesanan, findProduk, insertPesanan, lockPermintaan, nextNomor, savePermintaan } from './pesanan.repo.js';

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
function calculatePesanan(request, baris) {
  const subtotal = baris.reduce((jumlah, row) => jumlah + row.qty * row.harga, 0);
  const diskon = request.diskon?.satuan === '%' ? Math.floor(subtotal * request.diskon.nilai / PERSEN_PENUH) : Math.floor(request.diskon?.nilai ?? 0);
  if (diskon > subtotal) throw validationError({ diskon: 'Periksa isian.' });
  const ongkir = request.ongkir ?? 0;
  return { subtotal, diskon, ongkir, total: subtotal - diskon + ongkir };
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
  const harga = calculatePesanan(request, baris);
  const nomor = await nextNomor(db);
  const id = await insertPesanan(db, { ...request, 'no': nomor, baris, ...harga, kurir: request.kurir ?? '', catatan: request.catatan ?? '' });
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
    await savePermintaan(db, { ...identitas, respons });
    return respons;
  });
}
