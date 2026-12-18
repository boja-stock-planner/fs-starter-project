import { withTransaction } from '../../shared/db.js';
import { recordCatatan } from '../../shared/catatanWriter.js';
import { conflict, notFound, validationError } from '../../shared/httpError.js';
import { formatResep, isResepValid } from './master.rules.js';
import {
  findOne,
  insertProduk,
  insertPemesan,
  updateMaster,
  findResep,
  insertBahan,
  replaceResep,
  findGramPerSachet,
} from './master.repo.js';

export async function createProduk(db, produk) {
  try {
    await insertProduk(db, produk);
  } catch (error) {
    if (error.code === '23505') throw Object.assign(conflict(`Kode ${produk.id} sudah dipakai.`), { fields: { id: 'Sudah dipakai' } });
    throw error;
  }
  return { id: produk.id };
}
export async function createPemesan(db, pemesan) {
  try {
    return await insertPemesan(db, pemesan);
  } catch (error) {
    if (error.code === '23505')
      throw Object.assign(conflict(`Kode ${pemesan.kode} sudah dipakai.`), {
        fields: { kode: 'Sudah dipakai' },
      });
    throw error;
  }
}
export async function changeMaster(db, { tabel, id, request, oleh }) {
  return withTransaction(db, async (tx) => {
    const sebelum = await findOne(tx, { tabel, id, lock: 'FOR UPDATE' });
    if (!sebelum) throw notFound('Tidak ditemukan.');
    const { alasan, ...perubahan } = request;
    const sesudah = await updateMaster(tx, { tabel, id, perubahan });
    await recordCatatan(tx, {
      bagian: tabel,
      aksi: 'Diubah',
      objekId: id,
      sebelum,
      sesudah,
      alasan,
      oleh,
    });
    return sesudah;
  });
}
export async function readResep(db, id) {
  const produk = await findOne(db, { tabel: 'produk', id });
  if (!produk) throw notFound('Produk tidak ditemukan.');
  return formatResep(produk, await findResep(db, id));
}
async function resolveBahan(tx, daftar) {
  const bahan = [];
  for (const baris of daftar) {
    const ingredient = baris.bahanId
      ? await findOne(tx, { tabel: 'bahan', id: baris.bahanId })
      : await insertBahan(tx, baris);
    if (!ingredient || bahan.some((entry) => entry.bahanId === ingredient.id))
      throw validationError({ bahan: 'Periksa bahan.' });
    bahan.push({
      bahanId: ingredient.id,
      nama: ingredient.nama,
      cara: ingredient.cara,
      jumlah: baris.jumlah,
    });
  }
  return bahan;
}
function createResepError(produk, resep, gramPerSachet) {
  if (produk.jenis !== 'sachet' || resep.totalGiling <= gramPerSachet) {
    return validationError({ bahan: 'Periksa bahan.' });
  }
  const format = new Intl.NumberFormat('id-ID');
  const error = validationError({ bahan: 'Total melebihi berat sachet' });
  error.message = `Total bahan giling ${format.format(resep.totalGiling)} g melebihi berat sachet ${format.format(gramPerSachet)} g.`;
  return error;
}
export async function saveResep(db, { id, request, oleh }) {
  return withTransaction(db, async (tx) => {
    const produk = await findOne(tx, { tabel: 'produk', id, lock: 'FOR UPDATE' });
    if (!produk) throw notFound('Produk tidak ditemukan.');
    const sebelum = formatResep(produk, await findResep(tx, id));
    const bahan = await resolveBahan(tx, request.bahan);
    const sesudah = formatResep(produk, bahan);
    const gramPerSachet = await findGramPerSachet(tx);
    if (!isResepValid(produk, sesudah, gramPerSachet)) throw createResepError(produk, sesudah, gramPerSachet);
    await replaceResep(tx, id, bahan);
    await recordCatatan(tx, {
      bagian: 'resep',
      aksi: 'Diubah',
      objekId: id,
      sebelum,
      sesudah,
      alasan: request.alasan,
      oleh,
    });
    return readResep(tx, id);
  });
}
