# Laporan MS2 dan MS3

## A1 — Kontrak dan mock intent

- Memperbarui Lampiran A.14 sesuai respons `/classify` yang sudah ada pada `ae/jamu-intent/scratch_api.py` dan `classify_logic.py`: `intent`, `skor`, `model`, `aksi`, dan `pilihan`.
- Menambahkan skenario mock `ambigu` dan `resep` serta validasi konfigurasinya. Tes baru semula gagal dan kemudian lulus.
- Keputusan: mengikuti bentuk AE yang mengirim dua pilihan tanpa skor kedua; tidak menambahkan `kandidat` yang tidak ada di respons AE.
- RAGU: `/ask` belum tersedia di AE sehingga kontraknya belum dikonfirmasi AE. Skor kedua tidak tersedia untuk memeriksa selisih 0,15 secara mandiri; perlu kesepakatan AE untuk A4.
- RAGU: diff A.14 belum dikirim ke AE karena tidak tersedia tujuan atau kanal komunikasi dalam instruksi.
- Pemeriksaan: `npm run check` lulus (API 176 tes; web 83 tes, 3 todo yang sudah ada). Pemeriksaan pertama dalam sandbox gagal karena akses localhost dan proses anak dibatasi; pemeriksaan ulang dengan akses lokal lulus.
