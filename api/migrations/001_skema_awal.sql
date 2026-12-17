-- Up Migration
CREATE TABLE pemesan (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), kode text UNIQUE, nama text, area text, tipe text, aktif boolean);
CREATE TABLE produk (id text PRIMARY KEY, nama text, jenis text CHECK (jenis IN ('sachet', 'kiloan')), harga int, aktif boolean);
CREATE TABLE bahan (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nama text, cara text);
CREATE TABLE pengaturan (kunci text PRIMARY KEY, nilai jsonb);
CREATE TABLE resep_bahan (produk_id text REFERENCES produk(id) ON DELETE RESTRICT, bahan_id uuid REFERENCES bahan(id) ON DELETE RESTRICT, jumlah numeric);
CREATE TABLE unggahan (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), waktu timestamptz, nama_file text, baris_ok int, baris_gagal int, galat jsonb);
CREATE TABLE pesanan (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), no text UNIQUE, pemesan_id uuid REFERENCES pemesan(id) ON DELETE RESTRICT, tanggal date, status_kirim text CHECK (status_kirim IN ('baru', 'dikirim', 'batal')), status_bayar text CHECK (status_bayar IN ('belum', 'sebagian', 'lunas')), diskon int, ongkir int, kurir text, revisi int, unggahan_id uuid REFERENCES unggahan(id) ON DELETE RESTRICT);
CREATE TABLE pesanan_baris (pesanan_id uuid REFERENCES pesanan(id) ON DELETE RESTRICT, produk_id text REFERENCES produk(id) ON DELETE RESTRICT, qty numeric, unit text CHECK (unit IN ('pcs', 'kg')), harga int, UNIQUE (pesanan_id, produk_id));
CREATE TABLE pembayaran (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), pesanan_id uuid REFERENCES pesanan(id) ON DELETE RESTRICT, tanggal date, nominal int, cara text);
CREATE TABLE produksi (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), kode text UNIQUE, mulai date, selesai date, status text CHECK (status IN ('direncanakan', 'dibuat', 'selesai', 'batal')));
CREATE TABLE produksi_baris (produksi_id uuid REFERENCES produksi(id) ON DELETE RESTRICT, produk_id text REFERENCES produk(id) ON DELETE RESTRICT, rencana int, jadi int);
CREATE TABLE hitung_rak (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), waktu timestamptz, oleh text);
CREATE TABLE hitung_rak_baris (hitung_rak_id uuid REFERENCES hitung_rak(id) ON DELETE RESTRICT, produk_id text REFERENCES produk(id) ON DELETE RESTRICT, catatan_sistem int, hitungan int, alasan text);
CREATE TABLE forecast_run (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), waktu timestamptz, model text, metrik jsonb, data_sampai date);
CREATE TABLE forecast (run_id uuid REFERENCES forecast_run(id) ON DELETE RESTRICT, produk_id text REFERENCES produk(id) ON DELETE RESTRICT, periode_mulai date, perkiraan int, bawah int, atas int, mae int);
CREATE TABLE catatan (id bigserial PRIMARY KEY, waktu timestamptz, bagian text, aksi text, objek_id text, sebelum jsonb, sesudah jsonb, alasan text, oleh text);
CREATE FUNCTION reject_catatan_change() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'catatan bersifat append-only'; END $$;
CREATE TRIGGER catatan_append_only BEFORE UPDATE OR DELETE ON catatan FOR EACH ROW EXECUTE FUNCTION reject_catatan_change();
CREATE TABLE ai_riwayat (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), waktu timestamptz, halaman text, pertanyaan text, intent text, skor numeric, jawaban text, sumber jsonb, filter jsonb, status text CHECK (status IN ('ok', 'template', 'tanya_balik', 'ditolak', 'gagal')), latensi_ms int);
CREATE INDEX ON resep_bahan (produk_id); CREATE INDEX ON resep_bahan (bahan_id);
CREATE INDEX ON pesanan (pemesan_id); CREATE INDEX ON pesanan (unggahan_id); CREATE INDEX ON pesanan (tanggal);
CREATE INDEX ON pesanan_baris (pesanan_id); CREATE INDEX ON pesanan_baris (produk_id);
CREATE INDEX ON pembayaran (pesanan_id);
CREATE INDEX ON produksi_baris (produksi_id); CREATE INDEX ON produksi_baris (produk_id);
CREATE INDEX ON hitung_rak_baris (hitung_rak_id); CREATE INDEX ON hitung_rak_baris (produk_id);
CREATE INDEX ON forecast (run_id); CREATE INDEX ON forecast (produk_id);

-- Down Migration
DROP TABLE ai_riwayat, catatan, forecast, forecast_run, hitung_rak_baris, hitung_rak, produksi_baris, produksi, pembayaran, pesanan_baris, pesanan, unggahan, resep_bahan, pengaturan, bahan, produk, pemesan;
DROP FUNCTION reject_catatan_change();
