import { FORECAST_HORIZON_HARI } from '../../shared/forecastPeriod.js';
import { validationError } from '../../shared/httpError.js';
import { withTransaction } from '../../shared/db.js';
import { lockProdukStok } from '../../shared/stockLock.repo.js';
import { recordCatatan } from '../../shared/catatanWriter.js';
import { findStock, insertCount, lockCounts } from './gudang.repo.js';

export async function readStock(db) {
  const rows = await findStock(db);
  const counted = rows.filter((row) => row.hitung_waktu);
  if (!counted.length) return { sudahPernahDihitung: false, produk: [] };
  return {
    hitungTerakhir: new Date(
      Math.max(...counted.map((row) => new Date(row.hitung_waktu).getTime())),
    ),
    sudahPernahDihitung: true,
    produk: counted.map((row) => ({
      produkId: row.produk_id,
      nama: row.nama,
      isi: row.isi,
      perHari:
        row.perkiraan == null ? null : row.perkiraan / FORECAST_HORIZON_HARI,
      cukupHari: row.perkiraan
        ? row.isi / (row.perkiraan / FORECAST_HORIZON_HARI)
        : null,
      rincian: {
        hitungRak: row.hitung_rak,
        produksiSelesai: row.produksi_selesai,
        dikirim: row.dikirim,
      },
    })),
  };
}
export async function saveCount(pool, baris, oleh) {
  return withTransaction(pool, async (tx) => {
    await lockCounts(tx);
    await lockProdukStok(tx, baris.map((row) => row.produkId));
    const stock = new Map(
      (await findStock(tx)).map((row) => [row.produk_id, row]),
    );
    const records = baris.map((row) => ({
      ...row,
      catatanSistem: stock.get(row.produkId)?.isi,
    }));
    if (records.some((row) => !stock.has(row.produkId)))
      throw validationError({ baris: 'Periksa isian.' });
    if (
      records.some(
        (row) =>
          row.catatanSistem != null &&
          row.catatanSistem !== row.hitungan &&
          !row.alasan?.trim(),
      )
    )
      throw validationError({ alasan: 'Alasan wajib diisi.' });
    const hitungRakId = await insertCount(tx, oleh, records);
    const selisih = await recordDifferences(tx, records, oleh);
    return { hitungRakId, selisih };
  });
}

async function recordDifferences(tx, records, oleh) {
  const differences = records.filter(
    (row) => row.catatanSistem != null && row.catatanSistem !== row.hitungan,
  );
  for (const row of differences)
    await recordCatatan(tx, {
      bagian: 'Gudang',
      aksi: 'Hitung rak',
      objekId: row.produkId,
      sebelum: { isi: row.catatanSistem },
      sesudah: { isi: row.hitungan },
      alasan: row.alasan,
      oleh,
    });
  return differences.map((row) => ({
    produkId: row.produkId,
    catatanSistem: row.catatanSistem,
    hitungan: row.hitungan,
    selisih: row.hitungan - row.catatanSistem,
  }));
}
