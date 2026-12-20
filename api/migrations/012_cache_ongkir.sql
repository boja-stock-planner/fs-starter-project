-- Up Migration
CREATE TABLE cache_ongkir (kunci text PRIMARY KEY, hasil jsonb NOT NULL, waktu timestamptz NOT NULL DEFAULT now());

-- Down Migration
DROP TABLE cache_ongkir;
