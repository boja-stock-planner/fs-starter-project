import { describe, it } from 'vitest';

describe('perkiraan', () => {
  it.todo("Siapkan tabel penyimpanan satu kali perhitungan dan hasil per produk.");
  it.todo("Buat `POST /perkiraan/refresh`: ambil riwayat yang diperlukan, panggil FastAPI melalui klien internal, periksa respons, dan simpan hasil beserta waktu/model/metrik.");
  it.todo("Pastikan kegagalan refresh tidak menghapus hasil terakhir yang berhasil; sampaikan status gagal dan tanggal hasil terakhir.");
  it.todo("Buat `GET /perkiraan` untuk hasil terbaru, total, kisaran, status tiap produk, dan tanda jika hasil lebih lama dari data terbaru.");
  it.todo("Buat `GET /perkiraan/:produkId` untuk riwayat dan detail perkiraan satu produk; tangani produk yang tidak ada atau data kurang.");
  it.todo("Coba respons FastAPI yang gagal, lambat, kosong, dan tidak sesuai kontrak.");
});
