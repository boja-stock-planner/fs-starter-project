# Tes E2E

Tes smoke menjalankan browser Chromium melewati web, API, dan PostgreSQL. Buat database kosong `boja_e2e` pada PostgreSQL proyek, pasang Chromium dengan `npx playwright install chromium`, lalu jalankan `npm run test:e2e` dari root. Bila database memakai alamat lain, atur `E2E_DATABASE_URL`; nama database harus `boja_e2e`.

Sebelum setiap rangkaian tes, migrasi dijalankan dan isi database E2E direset dengan seed demo. Jangan gunakan database berisi data lain. Saat fitur baru selesai, tambahkan skenario T1–T8 dari halaman Cara mencoba (rencana teknis Lampiran D.2 langkah 5) dengan selektor peran atau label.
