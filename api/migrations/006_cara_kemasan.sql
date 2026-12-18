-- Up Migration
UPDATE bahan SET cara = 'kemasan' WHERE nama = 'Kemasan sachet' AND cara = 'luar';
ALTER TABLE bahan ADD CONSTRAINT bahan_cara_check CHECK (cara IN ('giling', 'luar', 'kemasan'));

-- Down Migration
ALTER TABLE bahan DROP CONSTRAINT bahan_cara_check;
