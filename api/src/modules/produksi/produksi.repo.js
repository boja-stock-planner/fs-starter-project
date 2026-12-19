const YEAR_PREFIX_DIGITS = 2;
const YEAR_MONTH_LENGTH = 7;

export async function findInputs(db, ids) {
  const produk = await db.query('SELECT id, nama, jenis, aktif FROM produk WHERE id = ANY($1::text[])', [ids]);
  const resep = await db.query('SELECT r.produk_id AS "produkId", b.nama, b.cara, r.jumlah::float AS jumlah FROM resep_bahan r JOIN bahan b ON b.id = r.bahan_id WHERE r.produk_id = ANY($1::text[])', [ids]);
  const pengaturan = await db.query('SELECT kunci, nilai FROM pengaturan');
  return { productMap: new Map(produk.rows.map((row) => [row.id, row])), recipes: resep.rows, settings: Object.fromEntries(pengaturan.rows.map((row) => [row.kunci, row.nilai])) };
}
export async function nextKode(db, mulai) {
  const bulan = mulai.slice(YEAR_PREFIX_DIGITS, YEAR_MONTH_LENGTH).replace('-', '');
  await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`produksi:${bulan}`]);
  const { rows } = await db.query("SELECT COALESCE(MAX(substring(kode from '[0-9]+$')::numeric), 0) + 1 AS nomor FROM produksi WHERE kode ~ $1", [`^PR-${bulan}-[0-9]+$`]);
  return `PR-${bulan}-${rows[0].nomor}`;
}
export async function insertProduksi(db, produksi) {
  const { rows } = await db.query("INSERT INTO produksi (kode, mulai, selesai, status) VALUES ($1, $2, $3, 'direncanakan') RETURNING id", [produksi.kode, produksi.mulai, produksi.selesai]);
  await insertBaris(db, rows[0].id, produksi.baris);
  return rows[0].id;
}
async function insertBaris(db, id, baris) {
  for (const row of baris) await db.query('INSERT INTO produksi_baris (produksi_id, produk_id, rencana) VALUES ($1, $2, $3)', [id, row.produkId, row.rencana]);
}
export async function findProduksi(db, id) {
  const { rows } = await db.query(`SELECT p.id, p.kode, p.mulai::text, p.selesai::text, p.status,
    COALESCE((SELECT json_agg(json_build_object('produkId', b.produk_id, 'nama', pr.nama, 'rencana', b.rencana, 'jadi', b.jadi, 'alasan', b.alasan)) FROM produksi_baris b JOIN produk pr ON pr.id = b.produk_id WHERE b.produksi_id = p.id), '[]') AS baris
    , COALESCE((SELECT json_agg(json_build_object('id', c.id, 'waktu', c.waktu, 'teks', c.teks, 'oleh', c.oleh) ORDER BY c.waktu) FROM produksi_catatan c WHERE c.produksi_id = p.id), '[]') AS catatan
    FROM produksi p WHERE p.id::text = $1`, [id]);
  return rows[0];
}
export async function findProduksiBulan(db, bulan) {
  const { rows } = await db.query("SELECT id FROM produksi WHERE mulai < ($1 || '-01')::date + interval '1 month' AND COALESCE(selesai, mulai) >= ($1 || '-01')::date ORDER BY mulai DESC, kode DESC", [bulan]);
  return Promise.all(rows.map((row) => findProduksi(db, row.id)));
}
export async function lockProduksi(db, id) {
  const { rows } = await db.query('SELECT id FROM produksi WHERE id::text = $1 FOR UPDATE', [id]);
  return rows[0];
}
export async function updateProduksi(db, produksi) {
  await db.query('UPDATE produksi SET mulai = $2, selesai = $3 WHERE id = $1', [produksi.id, produksi.mulai, produksi.selesai]);
  await db.query('DELETE FROM produksi_baris WHERE produksi_id = $1', [produksi.id]);
  await insertBaris(db, produksi.id, produksi.baris);
}
export async function updateStatusProduksi(db, id, status) {
  await db.query('UPDATE produksi SET status = $2 WHERE id = $1', [id, status]);
}
export async function finishProduksi(db, id, jadi) {
  for (const row of jadi) await db.query('UPDATE produksi_baris SET jadi = $3, alasan = $4 WHERE produksi_id = $1 AND produk_id = $2', [id, row.produkId, row.jadi, row.alasan ?? null]);
  await db.query("UPDATE produksi SET status = 'selesai', selesai_pada = now() WHERE id = $1", [id]);
}
export async function insertCatatanProduksi(db, { id, teks, oleh }) {
  const { rows } = await db.query('INSERT INTO produksi_catatan (produksi_id, waktu, teks, oleh) VALUES ($1, now(), $2, $3) RETURNING id, waktu, teks, oleh', [id, teks, oleh]);
  return rows[0];
}
