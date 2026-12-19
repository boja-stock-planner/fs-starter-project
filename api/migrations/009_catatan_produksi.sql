-- Up Migration
ALTER TABLE produksi_baris ADD COLUMN alasan text;
CREATE TABLE produksi_catatan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  produksi_id uuid NOT NULL REFERENCES produksi(id) ON DELETE RESTRICT,
  waktu timestamptz NOT NULL,
  teks text NOT NULL,
  oleh text NOT NULL
);
CREATE INDEX ON produksi_catatan (produksi_id);
-- Down Migration
DROP TABLE produksi_catatan;
ALTER TABLE produksi_baris DROP COLUMN alasan;
