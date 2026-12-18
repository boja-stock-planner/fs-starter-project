import { describe, it } from 'vitest';

describe('gudang', () => {
  it.todo("Siapkan tabel hitung rak dan barisnya. Simpan waktu hitung dan siapa yang mencatat.");
  it.todo("Buat `GET /gudang`: tampilkan stok per produk, rincian asal angka, dan waktu hitung terakhir; jika belum pernah dihitung, kembalikan keadaan kosong yang jelas.");
  it.todo("Buat `POST /gudang/hitung-rak`: terima jumlah per produk, bandingkan dengan catatan sistem, dan wajibkan alasan jika ada selisih yang perlu dijelaskan.");
  it.todo("Buat `GET /gudang/hitung-rak` untuk melihat riwayat hitung.");
  it.todo("Di MVP, gunakan hasil hitung rak sebagai dasar stok. Siapkan perhitungan penambahan produksi selesai dan pengurangan kiriman untuk disambungkan saat fitur tersebut hadir di MS1.");
  it.todo("Coba hitung pertama, jumlah nol, jumlah negatif, selisih tanpa alasan, dan produk tidak dikenal.");
});
