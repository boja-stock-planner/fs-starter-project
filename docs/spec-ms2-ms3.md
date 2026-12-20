# Spec MS2 & MS3 FS: urutan task untuk agen

Mulai **setelah `spec-ms1.md` selesai**. Cara kerja, Definition of done, dan aturan di `spec-mvp.md` berlaku penuh. Dokumen ini hanya mencakup bagian **FS**. Pekerjaan AE dan DS hanya disebut sebagai ketergantungan.

| Hal | Sumber |
|---|---|
| Intent, routing, ambang, konteks per intent | `rencana-teknis.md` §6.2, §6.2a, §6.2b, §6.2c |
| Kontrak Tanya AI dan Express → FastAPI | `rencana-teknis.md` Lampiran A.10, A.14 |
| Ongkir & resi | `rencana-teknis.md` Lampiran B (B.2 kontrak, B.3 resi, B.4 daftar uji) |
| Bot Telegram & kunci internal | `rencana-teknis.md` §3.2 K12, K13 |
| Butir uji | `checklist-pengembangan.md` bagian MS2 dan MS3 (baris FS) |

## Aturan khusus MS2/MS3

- **Resep tidak pernah keluar ke LLM.** Isi `resep_bahan` tidak boleh ada di body `/ask`, di dokumen RAG, maupun di log. Setiap task yang menyentuh `ai` wajib punya tes yang memeriksa body ke `mlClient` tidak memuat nama bahan atau jumlah resep.
- **FS dan AE tidak saling menunggu.** Setiap perubahan kontrak FastAPI ditulis dulu di Lampiran A.14 dan di mock `mlClient` (`ML_MOCK_SKENARIO`). FS menguji ke mock. Integrasi ke FastAPI asli hanya satu langkah cek di akhir.
- **Kunci penyedia luar hanya di Express**, lewat `config.js`. Tidak ada env `VITE_` baru.

---

# MS2: jalur pertanyaan dan riwayat AI

Ketergantungan AE: `/classify` mengembalikan 6 intent (`data_produksi`, `data_perkiraan`, `data_bisnis`, `cara_sop`, `data_resep`, `luar`) beserta skor dua teratas, dan `/ask` mendukung RAG untuk `cara_sop`. Sampai AE siap, mock `mlClient` disesuaikan dulu dengan bentuk itu (task A1).

### A1. Kontrak dan mock intent baru
- **Kerjakan:** perbarui Lampiran A.14 dan mock `mlClient` agar `/classify` mengembalikan `{ intent, skor, kandidat: [{intent, skor}, {intent, skor}] }`. Mock skenario baru: `ambigu` (skor di bawah ambang §6.2b) dan `resep`.
- **Selesai bila:** tes `ai` yang ada tetap lulus; skenario baru bisa dipilih lewat env.
- **Koordinasi:** kirim diff A.14 ke AE sebelum lanjut. Kalau AE sudah punya bentuk lain, **ikuti bentuk AE** dan catat di laporan.

### A2. Konteks per intent
- **Sumber:** §6.2c (tabel field per intent dan pengenalan produk/pemesan/waktu)
- **Perubahan (20 Des 2026, usul AE):** pengenalan produk, pemesan, waktu, dan jumlah dikerjakan AE lewat `POST /extract` (lihat `ae/jamu-intent/docs/spec-ae.md` Tahap B). Express **tidak** membuat ulang logika pengenalan. Express mengirim teks + daftar master (produk, pemesan) ke `mlClient.extractEntities`, lalu memakai hasilnya sebagai filter. Tambah `extractEntities` ke `mlClient` beserta mock-nya. Selama `/extract` belum siap, mock mengembalikan filter kosong (bawaan).
- **API:** satu fungsi pengambil konteks per intent di modul `ai` (`buildKonteksProduksi`, `buildKonteksPerkiraan`, `buildKonteksBisnis`). Masing-masing membaca DB dengan SQL milik modul `ai` sendiri, tanpa mengimpor modul lain. Pengenalan nama produk, pemesan/kota, dan kata waktu ("bulan lalu", "minggu ini") memakai daftar dari DB, bukan LLM. Kalau tidak cocok, pakai bawaan dan sebutkan filternya di jawaban. Simpan filter ke `ai_riwayat.filter`.
- **Selesai bila:** 20 pertanyaan uji `data_bisnis`/`data_perkiraan` dengan nama dan kata waktu berbeda ditulis sebagai tes tabel, dan setiap kasus yang salah tangkap tercatat di laporan; body ke `/ask` hanya berisi field intent itu.

### A3. Resep tanpa LLM
- **Sumber:** §6.2a
- **API:** intent `data_resep` dijawab dengan template dari `resep_bahan` di Express. `/ask` **tidak dipanggil**. `status: "template"`.
- **Selesai bila:** tes membuktikan `mlClient.askQuestion` tidak terpanggil untuk `data_resep`, dan tidak ada body ke ML yang memuat isi resep pada intent apa pun.

### A4. Tanya balik untuk pertanyaan ambigu
- **Sumber:** §6.2b
- **API:** skor di bawah ambang → `status: "tanya_balik"` dengan dua pilihan intent, tanpa memanggil `/ask`. Request berikutnya boleh membawa `intent` pilihan admin (tambahkan ke schema dan `openapi.yaml`).
- **Web:** pilihan tampil sebagai tombol di chat; klik mengirim ulang pertanyaan yang sama dengan intent terpilih.
- **Selesai bila:** dengan `ML_MOCK_SKENARIO=ambigu`, alur dua langkah berjalan dan kedua langkahnya tersimpan di `ai_riwayat`.

### A5. Riwayat dan sumber di panel AI
- **API:** `GET /ai/riwayat?page` (paginasi `shared/pagination.js`, terbaru dulu). Tambah ke `openapi.yaml`. Periksa dulu apakah M8 sudah membuatnya; kalau sudah, cukup lengkapi tes.
- **Web:** di panel Tanya AI, tampilkan `IntentTag`, daftar `sumber` (judul dokumen untuk `cara_sop`, nama data untuk `data_*`), dan tab Riwayat dengan keadaan kosong dan gagal.
- **Selesai bila:** riwayat bertahan setelah muat ulang, dan jawaban `cara_sop` dari mock menampilkan judul sumbernya.

### A6. Uji integrasi dengan FastAPI asli
- Jalankan FastAPI AE secara lokal, set `ML_URL` dan `ML_INTERNAL_KEY`, lalu ulangi tes manual satu pertanyaan per intent. Tulis hasilnya di laporan. Jangan ubah kode FS untuk menyesuaikan perilaku AE tanpa memperbarui A.14.

**MS2 selesai bila:** tiap intent lewat jalurnya, resep tidak pernah keluar ke LLM (dibuktikan tes), dan admin bisa melihat sumber serta riwayat.

---

# MS3: tambahan kalau waktu cukup

Task MS3 **saling lepas**. Tim memilih mana yang dikerjakan; jangan kerjakan semuanya kalau waktu sempit. Urutan saran berdasarkan nilai untuk demo: **B5 → B1 → B2 → B3 → B4**.

## Keputusan bawaan

| Hal | Keputusan |
|---|---|
| Penyedia ongkir & resi | RajaOngkir (Komerce), sesuai B.1. Hanya `api/src/modules/ongkir/ongkirClient.js` yang tahu URL dan header penyedia |
| Kalau penyedia tidak bisa | Ongkir manual **selalu** tersedia di form, bukan hanya cadangan (B.1). Semua fitur ongkir harus bisa dimatikan dengan env `ONGKIR_API_KEY` kosong, dan aplikasi tetap jalan |
| Tes | Tes otomatis **tidak pernah** memanggil API penyedia sungguhan. `ongkirClient` punya mode mock seperti `mlClient` (`ONGKIR_MOCK_SKENARIO=normal\|kunci-salah\|kuota-habis\|resi-salah`) |
| Berat | `Σ sachet × 12 g + Σ kiloan × 1000 g`. Simpan `BERAT_SACHET_GRAM = 12` sebagai konstanta dengan tanda [ASUMSI] di halaman Cara mencoba sampai klien mengonfirmasi |
| Cache | Tabel `cache_ongkir (kunci text PK, hasil jsonb, waktu timestamptz)`: tarif 24 jam (B.2 langkah 5), lacak 3 jam, dan berhenti dipanggil setelah `terkirim` (B.3) |
| Pelaku dari bot | `telegram:<chat_id>`, tidak pernah dari body |

### B1. Tujuan ongkir pemesan
- **Sumber:** B.2 langkah 3, kontrak `GET /ongkir/tujuan`
- **API:** modul `ongkir` + `ongkirClient`. Migrasi `pemesan.tujuan_ongkir_id`, `pemesan.tujuan_ongkir_nama`, dan `pengaturan.asalOngkirId`. `tujuanOngkirId` di response pemesan sekarang terisi dari kolom (bukan `null` tetap). Mengubah tujuan = `PATCH /pemesan/:id` dengan alasan, ditulis ke `catatan`.
- **Web:** pencarian kota di form pemesan (Pengaturan → Daftar) dan isian asal di Angka dasar.
- **Selesai bila:** dengan `ONGKIR_API_KEY` kosong, form pemesan tetap bisa disimpan tanpa tujuan.

### B2. Cek ongkir di form pesanan
- **Sumber:** B.2 kontrak `GET /ongkir`, B.4
- **API:** berat dihitung di backend dari baris; error sesuai B.2 (`409` tujuan belum diatur, `502 EXT_API_ERROR`). Tambah `EXT_API_ERROR` ke katalog error.
- **Web:** bagian Pengiriman di `OrderForm`: tombol "Cek ongkir" (tidak memanggil API setiap kali qty diketik), daftar pilihan, dan input manual. Ongkir yang tersimpan di nota adalah angka saat dicatat.
- **Selesai bila:** semua butir B.4 untuk ongkir lulus sebagai tes dengan mock.

### B3. Resi dan lacak
- **Sumber:** B.3
- **API:** migrasi kolom `kurir_kode`, `resi`, `lacak_terakhir`, `lacak_waktu`. `POST /pesanan/:id/resi` (hanya untuk nota `dikirim`), `GET /pesanan/:id/lacak` dengan normalisasi status. Respons gagal **tidak** menimpa `lacak_terakhir`.
- **Web:** isian resi saat Tandai dikirim, tombol "Cek posisi paket" di detail nota, waktu pembaruan, dan pesan gagal.
- **Selesai bila:** butir B.4 untuk resi lulus sebagai tes; lacak kedua dalam 3 jam memakai cache.

### B4. Jalur internal untuk bot Telegram
- **Sumber:** §3.2 K13; checklist MS3 2. Bot-nya sendiri milik AE. FS hanya menyediakan pintu masuk.
- **API:** middleware `requireInternalKey` untuk header `X-Bot-Key` (env `BOT_INTERNAL_KEY`, ≥32 karakter, perbandingan waktu-konstan). Middleware ini hanya dipasang di route yang dibutuhkan bot: `POST /ai/tanya` dan `GET /saran-produksi`, sebagai alternatif dari cookie sesi. Bot mengirim `X-Telegram-Chat-Id`; `req.user = { sub: "telegram:<chat_id>", role: "bot" }`. Route tulis lain menolak `role: "bot"` dengan `403`. Rate limit `/ai/tanya` tetap berlaku.
- **Selesai bila:** tanpa kunci → `401`; kunci benar → pertanyaan tercatat di `ai_riwayat` dengan `oleh = telegram:<chat_id>`; kunci bot ke `PATCH /pengaturan` → `403`.
- **Catatan:** ini peran kedua pertama di aplikasi. Buat `requireRole` sekarang (sesuai rencana Task 16), tetapi hanya untuk memblokir `bot`, bukan untuk membangun sistem peran lengkap.

### B5. Aksesibilitas dan HP
- **Sumber:** checklist MS3 2 baris FS terakhir
- **Kerjakan:** di alur utama (Masuk, Beranda, Hitung, Isi gudang, Pesanan, Tanya AI): semua aksi bisa dilakukan dengan keyboard dan fokus terlihat; setiap input punya label; kontras teks lolos WCAG AA di tema terang dan gelap; target sentuh minimal 44×44 px di 375 px; tidak ada scroll horizontal di 375 px.
- **Tes:** tambah `@axe-core/playwright` ke E2E untuk halaman-halaman itu (tidak ada pelanggaran `serious`/`critical`), plus satu tes navigasi keyboard di alur catat pesanan.
- **Selesai bila:** tes axe hijau dan daftar temuan manual yang belum diperbaiki tercatat di laporan.

## Di luar MS2/MS3 FS

RAG dan indeks dokumen, tuning ambang intent, deteksi pesanan tidak biasa (AE/DS); bot Telegram itu sendiri (AE); sesi uji pengguna (semua, bukan agen). Backlog: banyak akun manusia dan peran lengkap, draf pesanan dari chat WA, kas/gaji, kirim sebagian.
