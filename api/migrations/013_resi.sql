-- Up Migration
ALTER TABLE pesanan ADD COLUMN kurir_kode text;
ALTER TABLE pesanan ADD COLUMN resi text;
ALTER TABLE pesanan ADD COLUMN lacak_terakhir jsonb;
ALTER TABLE pesanan ADD COLUMN lacak_waktu timestamptz;

-- Down Migration
ALTER TABLE pesanan DROP COLUMN kurir_kode;
ALTER TABLE pesanan DROP COLUMN resi;
ALTER TABLE pesanan DROP COLUMN lacak_terakhir;
ALTER TABLE pesanan DROP COLUMN lacak_waktu;
