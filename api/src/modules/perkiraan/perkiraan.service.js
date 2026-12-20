import { notFound } from '../../shared/httpError.js';
import {
  findForecast,
  findHistory,
  findProduct,
  findRun,
} from './perkiraan.repo.js';
function describeTrend(tren) {
  if (!tren || typeof tren === 'object') return tren;
  const labels = {
    naik: 'naik dari biasanya',
    turun: 'turun dari biasanya',
    datar: 'mirip biasanya',
  };
  return { arah: tren, persen: null, label: labels[tren] ?? null };
}
export async function readForecast(db) {
  const run = await findRun(db);
  if (!run)
    return {
      data: { run: null, total: null, produk: [] },
      meta: { basi: false },
    };
  const produk = (await findForecast(db, run.id)).map((row) => ({
    ...row,
    tren: describeTrend(row.tren),
  }));
  const total = Object.fromEntries(
    ['perkiraan', 'bawah', 'atas'].map((key) => [
      key,
      produk.reduce((sum, row) => sum + (row[key] ?? 0), 0),
    ]),
  );
  return {
    data: {
      run: {
        id: run.id,
        model: run.model,
        waktu: run.waktu,
        dataSampai: run.dataSampai,
        wape: run.metrik?.wape ?? null,
      },
      total,
      produk: produk.map((row) =>
        row.status === 'data_kurang'
          ? {
              ...row,
              pesan: 'Perkiraan muncul setelah ada minimal 3 bulan data.',
            }
          : row,
      ),
    },
    meta: { basi: run.basi },
  };
}
export async function readProductForecast(db, id) {
  const product = await findProduct(db, id);
  if (!product) throw notFound('Produk tidak ditemukan.');
  const run = await findRun(db);
  const forecast = run
    ? (await findForecast(db, run.id)).find((row) => row.produkId === id)
    : null;
  return {
    produkId: id,
    nama: product.nama,
    ...forecast,
    riwayat: await findHistory(db, id),
    uji: null,
    alasan: [],
  };
}

export async function readProductExplanation(db, mlClient, id) {
  const product = await findProduct(db, id);
  if (!product) throw notFound('Produk tidak ditemukan.');
  const run = await findRun(db);
  const forecast = run ? (await findForecast(db, run.id)).find((row) => row.produkId === id) : null;
  const tren = describeTrend(forecast?.tren ?? null);
  if (!forecast || forecast.status === 'data_kurang') {
    return { produkId: id, nama: product.nama, perkiraan: null, bawah: null, atas: null, tren, penjelasan: 'Perkiraan muncul setelah ada minimal 3 bulan data.', faktor: [], sumber: [], status: 'data_kurang', templateGuard: false };
  }
  const riwayat = await findHistory(db, id);
  const explanation = await mlClient.explainForecast({ produkId: id, nama: product.nama, perkiraan: forecast.perkiraan, bawah: forecast.bawah, atas: forecast.atas, mae: forecast.mae, tren, riwayat, faktor: [] });
  return { produkId: id, nama: product.nama, perkiraan: forecast.perkiraan, bawah: forecast.bawah, atas: forecast.atas, tren, ...explanation };
}
