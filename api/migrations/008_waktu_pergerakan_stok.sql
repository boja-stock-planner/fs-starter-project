-- Up Migration
ALTER TABLE pesanan ADD COLUMN dikirim_pada timestamptz;
ALTER TABLE produksi ADD COLUMN selesai_pada timestamptz;
UPDATE pesanan SET dikirim_pada = tanggal WHERE status_kirim = 'dikirim';
CREATE OR REPLACE VIEW v_isi_gudang AS
SELECT p.id AS produk_id, p.nama, h.waktu AS hitung_waktu, h.hitungan AS hitung_rak,
       COALESCE(k.dikirim, 0)::int AS dikirim,
       CASE WHEN h.hitungan IS NULL THEN NULL ELSE h.hitungan + COALESCE(pr.jadi, 0)::int - COALESCE(k.dikirim, 0)::int END AS isi,
       COALESCE(pr.jadi, 0)::int AS produksi_selesai
FROM produk p
LEFT JOIN LATERAL (
  SELECT hr.waktu, hb.hitungan FROM hitung_rak_baris hb JOIN hitung_rak hr ON hr.id = hb.hitung_rak_id
  WHERE hb.produk_id = p.id ORDER BY hr.waktu DESC, hr.id DESC LIMIT 1
) h ON true
LEFT JOIN LATERAL (
  SELECT SUM(pb.qty) AS dikirim FROM pesanan_baris pb JOIN pesanan ps ON ps.id = pb.pesanan_id
  WHERE pb.produk_id = p.id AND pb.unit = 'pcs' AND ps.status_kirim = 'dikirim' AND ps.dikirim_pada > h.waktu
) k ON true
LEFT JOIN LATERAL (
  SELECT SUM(pb.jadi) AS jadi FROM produksi_baris pb JOIN produksi ps ON ps.id = pb.produksi_id
  WHERE pb.produk_id = p.id AND ps.status = 'selesai' AND ps.selesai_pada > h.waktu
) pr ON true
WHERE p.jenis = 'sachet' AND p.aktif;
-- Down Migration
DROP VIEW v_isi_gudang;
CREATE VIEW v_isi_gudang AS
SELECT p.id AS produk_id, p.nama, h.waktu AS hitung_waktu, h.hitungan AS hitung_rak,
       COALESCE(k.dikirim, 0)::int AS dikirim,
       CASE WHEN h.hitungan IS NULL THEN NULL ELSE h.hitungan - COALESCE(k.dikirim, 0)::int END AS isi
FROM produk p
LEFT JOIN LATERAL (
  SELECT hr.waktu, hb.hitungan FROM hitung_rak_baris hb JOIN hitung_rak hr ON hr.id = hb.hitung_rak_id
  WHERE hb.produk_id = p.id ORDER BY hr.waktu DESC, hr.id DESC LIMIT 1
) h ON true
LEFT JOIN LATERAL (
  SELECT SUM(pb.qty) AS dikirim FROM pesanan_baris pb JOIN pesanan ps ON ps.id = pb.pesanan_id
  WHERE pb.produk_id = p.id AND pb.unit = 'pcs' AND ps.status_kirim = 'dikirim' AND ps.tanggal > h.waktu::date
) k ON true
WHERE p.jenis = 'sachet' AND p.aktif;
ALTER TABLE produksi DROP COLUMN selesai_pada;
ALTER TABLE pesanan DROP COLUMN dikirim_pada;
