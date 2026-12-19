import { parsePagination, toPaginationMeta } from '../../shared/pagination.js';
import { findCatatan } from './catatan.repo.js';
import { formatRingkas } from './catatan.rules.js';

function formatCatatan(row) {
  const id = Number(row.id);
  return { ...row, id: Number.isSafeInteger(id) ? id : row.id, ringkas: formatRingkas(row) };
}
export async function readCatatan(db, query) {
  const pagination = parsePagination(query);
  const catatan = await findCatatan(db, query.bagian, pagination);
  return { data: catatan.rows.map(formatCatatan), meta: toPaginationMeta({ ...pagination, total: catatan.total }) };
}
