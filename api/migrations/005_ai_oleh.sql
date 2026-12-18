-- Up Migration
ALTER TABLE ai_riwayat ADD COLUMN oleh text;
-- Down Migration
ALTER TABLE ai_riwayat DROP COLUMN oleh;
