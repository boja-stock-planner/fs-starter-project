# Web

Web memakai React, Vite, dan TanStack Query. Jalankan dari root repo sesuai README utama; Vite meneruskan `/api` ke API lokal.

## Menambah fitur

Gunakan `src/features/pengaturan/` sebagai contoh. Tulis tes yang gagal lebih dulu, lalu buat komponen dan fungsi API untuk fitur tersebut. Jalankan `npm run check -w web` sampai lulus.

Fitur tidak mengimpor fitur lain. Kebutuhan bersama ditempatkan di `src/shared/`; hanya `src/shared/api/` yang mengimpor Axios. Gunakan token dari `src/styles/tokens.css` dan komponen `src/shared/ui/`, serta ambil teks dan tampilan dari `mockup/index.html`.

## Contoh dan menjalankan tes

`AngkaDasarTab.test.jsx` memakai Testing Library dan MSW untuk memeriksa alur: mengisi angka, memberi alasan, dan memastikan request hanya membawa nilai yang berubah. Misalnya:

```js
fireEvent.click(screen.getByRole('button', { name: 'Simpan perubahan' }));
expect(screen.getByRole('dialog')).toBeInTheDocument();
```

Jalankan contoh itu dengan `npm test -w web -- src/features/pengaturan/AngkaDasarTab.test.jsx`. Jalankan semua tes, lint, dan aturan batas dengan `npm run check -w web`. Tes antarmuka memakai respons HTTP simulasi dan tidak memerlukan server API.
