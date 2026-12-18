# Laporan MVP

## M1 — selesai

- API produk, pemesan, bahan, dan resep serta tab daftar dan resep telah dihubungkan. Tes API memakai PostgreSQL terisolasi; tes halaman menggunakan MSW.
- Perubahan harga tidak mengubah harga pada baris nota. Perubahan master dan resep disimpan bersama catatan dalam transaksi; kode duplikat ditolak.
- RAGU: mockup hanya menampilkan tombol tambah sebagai simulasi dan tidak menjelaskan formulir tambah/ubah. Formulir sederhana mengikuti nama kolom dan pola alasan Pengaturan.
- RAGU: ketentuan umum menyebut perubahan master dicatat, tetapi kontrak POST produk/pemesan tidak menerima alasan sementara `catatan.alasan` wajib. Implementasi mencatat PATCH dan PUT yang memiliki alasan; keputusan pencatatan saat membuat master perlu dikonfirmasi.
- Kontrak OpenAPI ditambah untuk POST/PATCH pemesan dan GET bahan karena operasi yang diminta M1 belum tercantum.
- RAGU: respons pemesan menyertakan `tujuanOngkirId: null` karena kontrak memuat field tersebut tetapi skema belum menyimpan tujuan ongkir.
- RAGU: nama bahan tidak dijamin unik oleh skema. Editor menolak menyimpan pilihan yang ambigu agar tidak memilih ID secara sembarang.
- Pemeriksaan: `npm run check` hijau dengan PostgreSQL tes terisolasi; tab daftar dan resep diperiksa pada 375 px dan 1280 px dalam tema terang dan gelap.

## Ringkasan

- Task selesai: M1.
- Task yang belum dimulai: M2–M9.
- RAGU: formulir tambah/ubah pada mockup, pencatatan saat membuat master, `tujuanOngkirId`, dan nama bahan ganda sebagaimana dijelaskan pada M1.
