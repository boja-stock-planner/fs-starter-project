# Kontribusi

Buat branch `fitur/<nama>` untuk setiap pekerjaan. Jaga PR tetap kecil dan minta satu orang lain untuk meninjau sebelum digabung.

## Memulai fitur

Jalankan `make:feature` untuk halaman atau `make:module` untuk modul API. Buka kontrak di `api/openapi.yaml` dan acuan tampilan di `docs/ref/`. Hapus `.skip` pada tes rumus yang dikerjakan, ubah `it.todo` menjadi tes sungguhan, lalu isi kode sampai tes hijau.

Gunakan nama yang jelas dan kode yang mudah dibaca. Letakkan aturan di tempat yang memilikinya, hindari nilai tanpa penjelasan, dan buat perubahan sesederhana kebutuhan.

Sebelum PR, jalankan `npm run check` dan `npm run test:e2e`. Periksa tampilan di lebar 375 px dan mode gelap, lalu bandingkan dengan `docs/ref/`. Perbarui kontrak API jika endpoint berubah. Pesan commit menggunakan Conventional Commits yang singkat, tanpa trailer atau jejak alat bantu AI.

Jalankan `npm run ref:screenshots` untuk memperbarui gambar acuan setelah mockup berubah.
