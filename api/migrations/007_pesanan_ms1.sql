-- Up Migration
ALTER TABLE pesanan ADD COLUMN catatan text NOT NULL DEFAULT '';
CREATE TABLE permintaan_idempoten (
  akun_id text NOT NULL,
  kunci text NOT NULL,
  endpoint text NOT NULL,
  respons jsonb NOT NULL,
  waktu timestamptz NOT NULL,
  PRIMARY KEY (akun_id, kunci)
);
-- Down Migration
DROP TABLE permintaan_idempoten;
ALTER TABLE pesanan DROP COLUMN catatan;
