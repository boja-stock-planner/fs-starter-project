import { describe, it } from 'vitest';

describe('saran', () => {
  it.todo("Tulis fungsi perhitungan saran berdasarkan perkiraan 30 hari, stok, pengaturan, dan produksi dalam proses bila tersedia; simpan aturan di satu tempat.");
  it.todo("Uji contoh manual di [rencana umum bagian 6](rencana-umum.md#6-acuan-membuat-data-sintetis): perkiraan 3.000, stok 1.000, tanpa proses → saran 1.500 sachet.");
  it.todo("Uji stok kosong, stok berlebih, hasil perkiraan nol, data perkiraan kurang, belum hitung rak, dan produksi dalam proses. Gunakan keputusan tim untuk kasus yang belum dijelaskan rumus.");
  it.todo("Buat `GET /saran-produksi`: kembalikan status, jumlah yang perlu dibuat, waktu mulai, langkah alasan, serta tanggal stok dan perkiraan yang dipakai.");
  it.todo("Pastikan tidak ada saran angka yang seolah pasti jika hitung rak atau perkiraan belum tersedia.");
});
