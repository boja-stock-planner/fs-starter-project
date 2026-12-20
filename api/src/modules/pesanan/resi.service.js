import { withTransaction } from '../../shared/db.js';
import { conflict, notFound } from '../../shared/httpError.js';
import { lockTracking, saveResi, saveTracking, readTrackingCache, saveTrackingCache } from './resi.repo.js';

export async function updateResi(pool, id, resi) {
  return withTransaction(pool, async (db) => {
    const order = await lockTracking(db, id);
    if (!order) throw notFound('Nota tidak ditemukan.');
    if (order.statusKirim !== 'dikirim') throw conflict('Resi hanya dapat dicatat pada nota yang sudah dikirim.');
    await saveResi(db, id, resi);
    return resi;
  });
}
export async function readTracking(pool, client, id) {
  return withTransaction(pool, async (db) => {
    const order = await lockTracking(db, id);
    if (!order || !order.resi) throw notFound('Nota ini belum punya nomor resi.');
    client.assertEnabled();
    if (order.tracking && (order.segar || order.tracking.terkirim)) return { ...order.tracking, diperbarui: order.diperbarui, cache: true };
    const key = JSON.stringify(['lacak', order.kurir, order.resi]);
    const cached = await readTrackingCache(db, key);
    if (cached) {
      await saveTracking(db, id, { tracking: cached.hasil, waktu: cached.waktu });
      return { ...cached.hasil, diperbarui: cached.waktu, cache: true };
    }
    const tracking = await client.lacak({ kurir: order.kurir, resi: order.resi });
    await saveTrackingCache(db, key, tracking);
    const diperbarui = await saveTracking(db, id, { tracking });
    return { ...tracking, diperbarui, cache: false };
  });
}
