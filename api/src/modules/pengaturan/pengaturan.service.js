import { withTransaction } from '../../shared/db.js';
import { recordCatatan } from '../../shared/catatanWriter.js';
import { findPengaturan, updatePengaturan } from './pengaturan.repo.js';
import { pickChangedPengaturan } from './pengaturan.rules.js';

export async function savePengaturan(pool, patch, oleh) {
  return withTransaction(pool, async (tx) => {
    const before = await findPengaturan(tx, true);
    const { sebelum, sesudah } = pickChangedPengaturan(before, patch.nilai);
    if (Object.keys(sesudah).length) {
      await updatePengaturan(tx, sesudah);
      await recordCatatan(tx, {
        bagian: 'Pengaturan',
        aksi: 'Angka dasar diubah',
        sebelum,
        sesudah,
        alasan: patch.alasan,
        oleh,
      });
    }
    return { ...before, ...sesudah };
  });
}
