-- Up Migration
ALTER TABLE produk ADD COLUMN alias text NOT NULL DEFAULT '';
-- Down Migration
ALTER TABLE produk DROP COLUMN alias;
