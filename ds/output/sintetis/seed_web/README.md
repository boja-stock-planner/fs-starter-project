# Seed web Boja — sintetis

Paket ini berisi **17 CSV, satu file per tabel** pada diagram `rencana-teknis.md`. Gunakan seluruhnya bersama-sama untuk database demo terpisah. Semua nama, transaksi, resep, nilai, riwayat AI, dan peristiwa merupakan contoh sintetis. Data bukan rekomendasi produksi dan tidak boleh dicampur dengan produksi nyata.

Database dan migrasi aplikasi belum tersedia di repo. CSV ini sudah dinormalisasi menurut rancangan, tetapi **belum diuji pada skema PostgreSQL aplikasi** yang nantinya dibuat. Jalankan `python3 ds/scripts/periksa_seed_web.py` untuk uji impor ke SQLite sementara dengan kunci primer dan asing; ini bukan migrasi atau seed aplikasi final.

## Urutan impor

1. `produk.csv`, `pemesan.csv`, `bahan.csv`, `pengaturan.csv`.
2. `resep_bahan.csv`, `unggahan.csv`, `hitung_rak.csv`, `produksi.csv`, `forecast_run.csv`.
3. `pesanan.csv`, `hitung_rak_baris.csv`, `produksi_baris.csv`, `forecast.csv`.
4. `pesanan_baris.csv`, `pembayaran.csv`, `catatan.csv`, `ai_riwayat.csv`.

UTF-8; header adalah nama kolom; kosong tanpa kutip = NULL, bukan nol; tanggal ISO, waktu ISO dengan zona `+07:00`; nilai `true`/`false` adalah boolean. Kolom `nilai`, `metrik`, `galat`, `sebelum`, `sesudah`, dan `sumber` adalah teks JSON valid untuk dimuat sebagai JSON/JSONB. Muat `kode` pemesan dan `no` nota sebagai teks agar nol di depan tetap terjaga. ID entitas mengikuti UUID deterministik kecuali ID produk adalah kode teks dan `catatan.id` bilangan; pasangan kunci baris digunakan untuk detail. Jalankan ulang generator hanya sebelum pemuatan, dan gunakan database kosong atau strategi upsert yang disepakati tim; impor berulang biasa akan bertabrakan dengan PK.

## Isi, hubungan dan satuan

| File | Isi dan hubungan | Jumlah |
|---|---|---:|
| `produk.csv` | `id` kode produk, `nama`, `jenis`, `harga` Rp/pcs atau Rp/kg, `aktif` | 23 |
| `pemesan.csv` | `id` UUID, `kode` teks, `nama`, `area`, `tipe`, `aktif` | 12 |
| `bahan.csv` | `id` UUID, nama bahan jamu umum, `cara` giling/luar/kemasan | 22 |
| `resep_bahan.csv` | FK `produk_id`, `bahan_id`, `jumlah` positif; g/pcs untuk sachet, kg/kg untuk kiloan, 1 untuk kemasan per sachet | 72 |
| `unggahan.csv` | ID, waktu, nama file fiktif, jumlah baris berhasil/gagal, galat JSON | 1 |
| `pesanan.csv` | UUID, `no`, FK `pemesan_id` dan `unggahan_id`, tanggal, status, diskon/ongkir Rp, kurir dan revisi | 238 |
| `pesanan_baris.csv` | FK `pesanan_id`, `produk_id`, `qty`, `unit`, `harga` Rp/unit; total = qty × harga | 2.413 |
| `pembayaran.csv` | UUID, FK `pesanan_id`, tanggal, nominal Rp, cara fiktif | 237 |
| `hitung_rak.csv` | UUID, waktu dan pelaku fiktif | 1 |
| `hitung_rak_baris.csv` | FK `hitung_rak_id`, `produk_id`, `catatan_sistem`, `hitungan`, `alasan` opsional; kuantitas sesuai jenis produk | 18 |
| `produksi.csv` | UUID, kode, mulai, selesai opsional, status | 2 |
| `produksi_baris.csv` | FK `produksi_id`, `produk_id`, rencana dan jadi opsional dalam pcs | 2 |
| `pengaturan.csv` | `kunci` dan `nilai` JSON; satuan dijelaskan di kamus induk | 11 |
| `forecast_run.csv` | UUID, waktu, `model=mock`, metrik JSON, tanggal data sampai | 1 |
| `forecast.csv` | FK `run_id`, `produk_id`, awal periode, perkiraan/bawah/atas pcs per 30 hari, MAE null | 13 |
| `catatan.csv` | ID, waktu, bagian, aksi, objek, nilai sebelum/sesudah JSON, alasan dan pelaku fiktif | 1 |
| `ai_riwayat.csv` | UUID, waktu, halaman, pertanyaan, intent, skor null, jawaban dan sumber contoh, status dan latensi contoh | 2 |

## Asumsi pemakaian

- Semua nota berasal dari satu **unggahan contoh**; peristiwa unggah pada akhir periode menggambarkan impor riwayat, bukan tanggal pembuatan nota. Pembayaran dan status adalah simulasi, bukan diambil dari sumber.
- Hitung rak adalah snapshot penutup hari 16 Desember. Pengiriman yang telah terjadi dianggap sudah tercermin dalam snapshot; jangan kurangi dua kali. Produk FA tidak memiliki baris hitung rak, artinya belum dihitung; produk lain dapat bernilai nol. Produksi `direncanakan` dan `dibuat` belum menambah stok.
- `catatan_sistem` disamakan dengan hasil hitung sebagai asumsi awal; tidak ada riwayat pergerakan sebelum hitung rak untuk merekonstruksinya. Catatan dan riwayat AI adalah ilustrasi fiktif, bukan bukti aksi pengguna atau respons layanan AI sungguhan. Skor AI kosong karena tidak ada model dijalankan.
- Forecast adalah mock rata-rata empat minggu lengkap, bukan model terlatih. FA tidak memiliki baris `forecast` karena data kurang; aplikasi harus menampilkan `data_kurang`, bukan nol. Awal periode 17 Desember adalah tanggal **perkiraan**, bukan transaksi masa depan. MAE null dan `model=mock` memerlukan dukungan skema/API saat implementasi; rencana lama menyebut model lain, sehingga kontrak final harus disepakati.
- `unggahan`, `ai_riwayat` dan field tambahan berpatokan pada rencana karena migrasi final belum ada. Aktor `admin-demo` adalah label, bukan akun login. Tidak ada contoh pembatalan, koreksi, produksi selesai, atau akun/kredensial. Skema harus menentukan validasi serta autentikasi sesungguhnya.

Generator sumber tunggal dan turunan seed:

```sh
python3 ds/scripts/buat_sintetis.py
python3 ds/scripts/buat_seed_web.py
python3 ds/scripts/periksa_sintetis.py
python3 ds/scripts/periksa_seed_web.py
```

`../` berisi dataset DS/AE dan contoh API/tes; `seed_web/` adalah paket siap impor untuk database demo. Lihat [README induk](../README.md) dan [kamus data](../data_dictionary.md) untuk sumber pola, keterbatasan statistik, evaluasi model dan pemeriksaan privasi.
