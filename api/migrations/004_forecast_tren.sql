-- Up Migration
ALTER TABLE forecast ADD COLUMN tren jsonb;
-- Down Migration
ALTER TABLE forecast DROP COLUMN tren;
