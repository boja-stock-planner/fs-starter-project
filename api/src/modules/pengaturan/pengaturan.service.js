import { withTransaction } from '../../shared/db.js';
import { recordCatatan } from '../../shared/catatanWriter.js';
import { findPengaturanAndLock, updatePengaturan } from './pengaturan.repo.js';
import { pickChangedPengaturan } from './pengaturan.rules.js';

function hasNoChanges(perubahan) {
  return Object.keys(perubahan).length === 0;
}

export async function savePengaturan(pool, permintaan, oleh) {
  return withTransaction(pool, async (tx) => {
    const pengaturanLama = await findPengaturanAndLock(tx);
    const { sebelum, sesudah } = pickChangedPengaturan(pengaturanLama, permintaan.nilai);
    if (hasNoChanges(sesudah)) return pengaturanLama;
    await updatePengaturan(tx, sesudah);
    await recordCatatan(tx, {
      bagian: 'Pengaturan',
      aksi: 'Angka dasar diubah',
      sebelum,
      sesudah,
      alasan: permintaan.alasan,
      oleh,
    });
    return { ...pengaturanLama, ...sesudah };
  });
}
