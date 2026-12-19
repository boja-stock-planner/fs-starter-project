-- Up Migration
ALTER TABLE pemesan ADD COLUMN tujuan_ongkir_id text, ADD COLUMN tujuan_ongkir_nama text;
INSERT INTO pengaturan (kunci, nilai) VALUES ('asalOngkirId', 'null'::jsonb) ON CONFLICT (kunci) DO NOTHING;

-- Down Migration
DELETE FROM pengaturan WHERE kunci = 'asalOngkirId';
ALTER TABLE pemesan DROP COLUMN tujuan_ongkir_id, DROP COLUMN tujuan_ongkir_nama;
