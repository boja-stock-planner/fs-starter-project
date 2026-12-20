# Perbaikan UI dan konfirmasi aksi Tanya AI — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Sol dapat mereview hasil; pemilik komponen bersama tetap satu implementer.

**Goal:** Menyamakan struktur dan interaksi aplikasi dengan mockup, memperbaiki bug yang menghambat alur, serta menyediakan rencana produksi yang dapat ditinjau dan dikonfirmasi dari Tanya AI.

**Architecture:** Perbaiki komponen bersama sebelum caller halaman. Pertahankan pemilik aturan bisnis/API sekarang; usulan AI berupa field domain terstruktur yang divalidasi, sedangkan hitung dan simpan memakai endpoint bisnis existing. Orkestrasi lintas fitur ditempatkan di `web/src/app`, tanpa impor antarf fitur/modul atau executor endpoint arbitrer.

**Tech Stack:** React, React Router, TanStack Query, Radix Dialog, CSS/tokens dan sprite SVG existing; Express, Joi, PostgreSQL; Vitest dan Playwright existing. Tidak menambah UI framework atau paket ikon.

**Spec:** `mockup/index.html`; `docs/superpowers/plans/2026-12-20-revisi-visual-mockup.md`; `docs/spec-mvp.md`, `docs/spec-ms1.md`, `docs/spec-ms2-ms3.md`; permintaan pengguna pada 20 Desember 2026 tentang semua drawer, ikon, tabel, rupiah, ongkir, serta konfirmasi aksi AI. Rencana ini adalah usulan untuk direview, belum persetujuan perubahan aturan finansial.

## Global Constraints

- "Jangan commit, push, atau deploy dulu."
- "Jangan hardcode angka mockup."
- Pertahankan fungsi, data API, validasi, autentikasi, serta perubahan workspace yang sudah ada. Jangan reset atau membersihkan perubahan milik pengguna.
- Mockup efektif adalah acuan: periksa cascade CSS, handler, dan deklarasi fungsi terakhir, lalu konfirmasi hasil browser. Tidak mendesain ulang halaman menurut selera.
- Ukuran wajib: 375 × 812 dan 1280 × 812, tema terang dan gelap. Tambahkan 768 px untuk panel tablet dan buka AI pada 1280 px untuk memeriksa header yang terdesak.
- Screenshot memakai fixture sintetis terisolasi; tes integrasi DB hanya `boja_test`/`boja_e2e`. Jangan menyimpan transaksi di database dev/produksi atau menghentikan server pengguna.
- Setiap paket berakhir dengan tes pemilik, screenshot reference/actual/side-by-side, dan catatan selisih. Gerbang visual diperiksa sebelum paket berikutnya; tidak memerlukan pertanyaan persetujuan berulang untuk pilihan implementasi rutin.
- Jangan melemahkan keterbacaan, keyboard, fokus, autentikasi, privasi resep, pemeriksaan stok, audit trail, atau idempotensi untuk menyamai mockup.

## Review Focus

- Cache lama dari halaman lain: perpindahan Gudang/Beranda/Produksi harus menerima bentuk respons yang sama (Task 1).
- Drawer panjang/nested dan keyboard HP: judul/konteks, scroll, Escape, fokus kembali, tombol terakhir, serta dialog alasan tetap dapat digunakan (Task 2).
- Koneksi terputus setelah penyimpanan: retry transaksi tidak menggandakan pembayaran/rencana; draft tidak hilang (Task 3 dan 7).
- Tanggal/angka kosong bukan nol: bulan kosong tidak crash, jadwal belum tersedia berlabel, MAE/kisaran kosong tidak menjadi `±–` atau 0 (Task 1 dan 5).
- Draft AI berubah atau sudah tersimpan: konfirmasi hanya berlaku pada draft yang ditinjau; history tidak mengeksekusi ulang, server menolak payload invalid (Task 7).

## Urutan dan batas paket

P0 = Task 0; P1 = Task 1; P2 = Task 2; P3 = Task 3; P4 = Task 4; P5 = Task 5; P6 = Task 6; P7 = Task 7; P8 = Task 8. Setiap paket dapat diperiksa sendiri. Pekerjaan sekarang hanya menyusun rencana.

### Task 0: Bekukan baseline dan fixture yang mewakili masalah nyata

**Files:** modify `e2e/scripts/captureVisualApp.js`; create `e2e/scripts/visualFixtures.js`, `e2e/scripts/visualManifest.json`; preserve `mockup/index.html` dan `docs/ref/`.

**Interfaces:** fixture memetakan URL API ke envelope respons resmi. Manifest mencatat route, state, viewport, tema, waktu WIB, locale, browser, fixture, dan path reference/actual. PNG screenshot aplikasi tidak menjadi golden mockup.

- [ ] Pindahkan bukti audit sementara `/tmp/boja-audit-2026-12-20/` ke lokasi evidence bernama baru saat eksekusi; catat bahwa data mockup dan aplikasi pada audit tidak identik.
- [ ] Ganti fixture kosong menjadi skenario bernama: nota panjang dengan >6 produk, 3 status bayar, 3 status kirim, beberapa halaman, produksi tanpa tanggal selesai, kalender lintas bulan, laporan 36 bulan, metrik null, dan daftar kosong sebagai skenario tersendiri.
- [ ] Bekukan tanggal 16 Desember 2026 sesuai rencana visual awal, locale `id-ID`, timezone `Asia/Jakarta`, font siap, dan animations disabled. Untuk penilaian angka, dokumentasikan pemetaan fixture ke data reference; untuk struktur gunakan checklist blok, jangan skor pixel global.
- [ ] Tambahkan self-check harness: route/state yang diminta benar-benar terbuka, fixture terpakai, dan semua file screenshot terbentuk. Jalankan capture ke direktori baru; buka baseline empat kombinasi sebelum mengubah produk.

### Task 1: Perbaiki bug data yang menghalangi pemeriksaan UI

**Files:** `web/src/features/gudang/gudangApi.js`, `web/src/features/beranda/berandaApi.js`, `web/src/features/produksi/produksiApi.js`, `web/src/features/gudang/GudangPage.jsx`, `web/src/features/beranda/BerandaPage.jsx`, `web/src/features/produksi/ProduksiPage.jsx`; tests pemilik dan create `web/src/app/operationalNavigation.test.jsx`.

**Interfaces:** semua `queryFn` untuk `['saran-produksi']` mengembalikan envelope HTTP sama; observer Gudang memakai `select` untuk mengambil `envelope.data.produk`. Tidak mengubah bentuk respons server.

- [ ] Tulis tes gagal dengan QueryClient yang sama: isi cache dari Gudang lalu buka Produksi, dan dari Beranda lalu buka Gudang. Pastikan tanggal dan status tetap terbaca, tanpa TypeError atau konten dashboard hilang.
- [ ] Jalankan tes tersebut; perbaiki bentuk cache pada pemiliknya. Hindari key baru untuk menyembunyikan ketidakkonsistenan respons yang sama.
- [ ] Tambah tes bulan dikosongkan: pertahankan bulan valid terakhir; tanggal selesai null tidak dicetak sebagai `null` dan kegiatan tetap muncul pada tanggal mulai. Gunakan rentang `selesai ?? mulai` konsisten pada kalender/detail/Beranda, sambil telusuri asal null tanpa menulis tanggal rekaan ke DB.
- [ ] Pisahkan produk `belum`/`belum-hitung` dari klaim Aman; bedakan belum diketahui, nol, dan aman. Samakan aturan produksi batal pada kalender dan detail, dengan status batal jelas jika histori ditampilkan.
- [ ] Jalankan `npm test -w web -- src/app/operationalNavigation.test.jsx src/features/gudang/GudangPage.test.jsx src/features/beranda/BerandaPage.test.jsx src/features/produksi/ProduksiPage.test.jsx` dan rekam state yang berubah.

### Task 2: Rapikan komponen bersama, seluruh drawer, dan kerangka tabel

**Files:** `web/src/shared/ui/Drawer.jsx`, `DataTable.jsx`, `ReasonDialog.jsx`, `StatusChip.jsx`, `web/src/shared/copy/status.js`, `web/src/styles/index.css`, `web/src/app/AppShell.jsx`; callers drawer di fitur; tests `shared/ui/layout.test.jsx`, `app/AppShell.test.jsx`.

**Interfaces:** pertahankan props `Drawer({open,title,onClose,children})`; tambahkan `description` opsional untuk konteks nomor nota/kode produksi. `DataTable` menambahkan `column.className` yang diterapkan pada th/td; caller menentukan kelas angka/tanggal/status/aksi, tanpa heuristik kolom global.

- [ ] Tambah tes perilaku drawer panjang dan dialog alasan: fokus masuk, Tab terkurung saat modal, Escape, fokus kembali, dan konfirmasi alasan tidak melewati validasi.
- [ ] Susun header judul/konteks + tombol `Icon name="x"` sejajar. Ikuti drawer mockup lebar maksimum560 px/full-height; padding24 px, bawah32 px dan safe area. Konten panjang tetap bisa digeser; tidak memaksakan sticky header/footer karena mockup tidak mensyaratkannya.
- [ ] Inventaris semua caller: pesanan baru/filter/detail/koreksi, perkiraan detail, detail hari/ubah/selesai/catatan produksi, dialog alasan. Terapkan wrapper form dengan gap sesuai acuan, konteks objek, dan kelompok aksi yang jelas.
- [ ] Hapus aturan `min-width:max-content` yang memaksa tabel mengikuti seluruh isi; tentukan minimum width pada tabel pemilik yang memang memerlukan scroll. Angka rata kanan; tanggal/status/tombol tidak patah; ringkasan teks mendapat ruang terbatas. Pertahankan padding sel yang sudah sesuai.
- [ ] Pakai sprite existing untuk saring, tutup, kirim, salin, unduh, tambah, hapus. Periksa seluruh nama symbol; jangan mengganti teks penting dengan ikon tanpa accessible name.
- [ ] Perbaiki header saat AI dock terbuka berdasarkan ruang yang tersisa, bukan viewport saja. Navbar HP mengikuti override efektif mockup berbentuk pil; klaim audit sebelumnya bahwa semua label wajib terlihat tidak dijadikan pekerjaan.
- [ ] Jalankan tes shared/shell, lint dan boundary web; capture seluruh jenis drawer serta header AI terbuka. Koreksi empat kombinasi sebelum melanjutkan.

### Task 3: Pesanan, nota, ongkir, dan ketepatan transaksi

**Files:** `web/src/features/pesanan/{PesananPage,OrderForm,OrderShipping,InvoiceView,OrderActions,OrderFulfillment,OrderTracking}.jsx`, `pesananApi.js`, `pesanan.css`; `web/src/shared/ongkir/OngkirLocationSearch.jsx`; `api/src/modules/pesanan/{pesanan.routes,pesanan.service,pesanan.repo}.js`, tests dan `api/openapi.yaml`; reuse `api/src/shared/permintaanIdempoten.repo.js`.

**Interfaces:** daftar tetap terpaginasikan server. Jika ringkasan membutuhkan jumlah produk eksak, tambah field read-only terstruktur pada query list dan OpenAPI; jangan memecah string berdasarkan koma untuk menghitung produk. Endpoint pembayaran menerima `Idempotency-Key` aditif; caller web memakai key stabil untuk payload yang sama.

- [ ] Tambah tes ringkasan >6 produk, status, filter gagal, urutan berubah di page>1, dan nota batal dicetak. Implementasikan isi dua produk + `+N lainnya` atau ringkasan unit seperti mockup; detail lengkap tetap ada di nota.
- [ ] Pisahkan toolbar, chip filter, total hasil, tabel, pagination berjarak dengan rentang hasil, dan catatan aturan. Gunakan status berwarna + label, aksi utama sesuai status, ikon saring, serta format tanggal/rupiah yang konsisten.
- [ ] Ikuti progressive disclosure form mockup: pemesan/tanggal dahulu, kemudian editor produk yang dipilih, harga/subtotal/ringkasan. Tampilkan pilihan produk untuk menambah baris; jangan memaksa mengisi seluruh katalog. Respons saran A tidak boleh menimpa draft B.
- [ ] Nota memakai `/boja.png`, subtotal/diskon/ongkir/total, status batal/lunas/sisa tagihan dan histori pembayaran. Pastikan aturan print diletakkan setelah aturan layar atau specificity tepat; periksa PDF terang/gelap.
- [ ] Ongkir: tampilkan loading, kosong, lokasi belum diset, provider tidak tersedia, error dan retry yang sesuai pemesan/baris terkini. Sediakan jalur ke pengaturan asal/tujuan serta ongkir manual. Uji mode mock setelah lokasi sintetis dikonfigurasi; layanan live hanya diklaim jika diuji dengan konfigurasi yang sah.
- [ ] Tambah tes integrasi DB pembayaran: retry key+payload sama mengembalikan pembayaran yang sama, key sama payload berbeda ditolak, pembayaran sengaja baru dengan key baru tetap dapat dicatat. Reuse mekanisme idempotensi existing: untuk endpoint pembayaran, JSON `respons` menyimpan snapshot request dan respons bisnis agar payload dapat dibandingkan tanpa tabel baru. Route meneruskan akun dan key ke service; caller lama tanpa header tetap kompatibel sebagai perilaku legacy, sedangkan UI baru selalu mengirim key. Update OpenAPI secara aditif.
- [ ] Buat tes reproduksi pecahan rupiah dan catat keputusan finansial terpisah: aturan pembulatan subtotal dan batas presisi kg harus disetujui sebelum patch uang. Jangan mengubah riwayat atau diam-diam membulatkan total dalam paket visual. Alur pembayaran AI menunggu masalah ini dan idempotensi selesai.
- [ ] Jalankan tes pesanan/ongkir pemilik dan E2E pesanan/ongkir pada DB terisolasi; capture daftar ramai, filter aktif, pagination, form, nota, bayar, ongkir gagal, dan print.

### Task 4: Produksi, Hitung, dan Gudang

**Files:** `web/src/features/produksi/{ProduksiPage,ProductionActions,ProductionEdit}.jsx`, `produksi.css`; `web/src/features/hitung/{HitungPage,PlanRowsEditor,SavePlanButton}.jsx`, `hitung.css`; `web/src/features/gudang/GudangPage.jsx`, `gudang.css`; tests pemilik.

**Interfaces:** hasil `/hitung-produksi`, `/produksi`, `/produksi/kalender` dan `/gudang` tetap menjadi sumber angka. Produksi integer dan kiloan kalkulasi desimal mengikuti kontrak existing; jangan menyamakan keduanya secara diam-diam.

- [ ] Kalender: satukan bulan, prev/next, legenda dan konteks kegiatan; gunakan sel/radius/overflow teks acuan. Detail hari memisahkan produksi/pesanan/perkiraan/libur/saran dan menyediakan jalan ke nota/rencana terkait.
- [ ] Daftar produksi meringkas isi, tidak menjumlah kg dan sachet, memberi alignment angka dan hierarki aksi. Drawer menyebut kode produksi/tanggal, bukan judul generik saja.
- [ ] Hitung: ikuti editor-bahan-jadwal mockup, ikon tambah/hapus/salin/simpan, jarak kelompok dan input angka. Input hitung kiloan mendukung presisi yang sudah diterima API; pesan batas integer simpan rencana tetap eksplisit. Kolom tanpa data tidak dipamerkan sebagai rincian yang tersedia.
- [ ] Gudang: rapikan alignment/status/total dan alasan. Setelah sukses, tampilkan konfirmasi jelas dan reset draft hitung agar angka lama tidak mudah terkirim ulang; gagal menyimpan mempertahankan isian.
- [ ] Tes null/zero, lintas bulan/tahun, libur, hasil produksi berbeda, simpan gagal, dan hitung kiloan. Jalankan tes fitur dan capture state utamanya pada empat kombinasi.

### Task 5: Laporan, Perkiraan, Pengaturan, dan halaman pendukung

**Files:** `web/src/features/laporan/{LaporanPage,ReportSummary,AdditionalReports}.jsx`, `laporan.css`; `web/src/features/perkiraan/{PerkiraanPage,KualitasPanel}.jsx`, `perkiraan.css`; `web/src/features/pengaturan/PengaturanPage.jsx`, `pengaturan.css`; `web/src/features/master/{MasterForm,MasterTabs,RecipeEditor,RecipeRows}.jsx`, `master.css`; pemilik Beranda/Catatan/Cara/Masuk bila ada selisih terbukti.

**Interfaces:** format uang hanya untuk nilai uang; rata-rata kuantitas/nota tetap kuantitas. Nilai kosong tidak diubah menjadi nol; metrik global tidak diberi judul per racikan. Format tampilan tidak mengubah payload edit.

- [ ] Grafik bulanan diuji dengan1,12,36 bulan: label pendek dan tick mengikuti kepadatan, tidak saling menimpa, dengan ringkasan/tabel yang dapat diakses. Jangan menghapus bulan dari perhitungan hanya untuk membuat grafik rapi.
- [ ] Tambah Rp pada omzet, tagihan dan nilai gudang; harga master memakai format uang. Buang `String(null/undefined)` pada kolom tampilan; beri fallback bermakna per jenis kolom.
- [ ] Perkiraan: null MAE/batas kisaran menampilkan keterangan belum tersedia; nol tetap0. Rapikan kartu, detail dan metadata; kualitas keseluruhan diberi judul sesuai data yang benar-benar tersedia.
- [ ] Pengaturan: jadikan wrapper pemilik gap antarkartu/callout, rapikan seluruh lima tab dan resep/upload. Ukur kontras pada background efektif sebelum mengganti token; posisi di luar elemen hero tidak membuktikan tab berada di background putih.
- [ ] Perbaiki wrapper scroll manual master/resep/laporan dengan pola region fokus existing; tetap sediakan label. Cocokkan Beranda, Catatan, Cara, Masuk terhadap checklist blok mockup, bukan menambah fitur spekulatif.
- [ ] Jalankan tes pemilik dan screenshot normal/empty/null/error; periksa empat kombinasi untuk seluruh route/tab yang disentuh.

### Task 6: Kembalikan tampilan dan interaksi chat Tanya AI

**Files:** `web/src/features/tanya-ai/TanyaAiPanel.jsx`, `tanya-ai.css`, `tanya-ai.copy.js`, `TanyaAiPage.test.jsx`; `web/src/app/AppShell.jsx`; existing `AiQuestionContext.jsx`.

**Interfaces:** pertahankan pertanyaan kontekstual, riwayat, klarifikasi, sumber dan error existing. Tab riwayat tetap ada sebagai fungsi aplikasi walaupun tidak digambar mockup.

- [ ] Tulis tes pesan pengguna langsung terlihat saat pending, gagal tidak menghapus pertanyaan, jawaban baru dapat dijangkau, riwayat tidak menampilkan tombol klarifikasi yang seolah aktif tetapi tidak bekerja.
- [ ] Satukan klasifikasi, jawaban dan footer sumber dalam bubble yang rapi; sapaan menjadi bubble. Saran pertanyaan mengikuti halaman dan produk nyata, bukan contoh produk yang tidak ada. Teks panjang/baris baru tidak merusak panel.
- [ ] Pulihkan ikon send/x dan hierarki header/body/saran/composer. Terapkan ukuran/breakpoint efektif mockup: dock desktop, floating tablet, panel HP di atas nav; hormati target sentuh dan safe area. Verifikasi computed dimensions, jangan menyalin deklarasi CSS yang sudah ditimpa.
- [ ] Periksa fokus/Escape/return-focus dan scroll saat keyboard/mobile; jangan biarkan panel menutupi aksi aplikasi tanpa jalur tutup yang jelas.
- [ ] Jalankan tes AI/shell dan capture kosong, pending, jawaban panjang, sumber, klarifikasi, error/retry serta riwayat; cek375/768/1280 px kedua tema.

### Task 7: Tambahkan aksi pertama AI berupa rencana produksi dengan konfirmasi

**Files:** modify `api/src/modules/ai/{ai.service,ai.schema,ai.rules}.js`, tests dan `api/openapi.yaml`; create `api/src/modules/ai/ai.proposal.rules.js` untuk aturan usulan; modify `web/src/features/tanya-ai/TanyaAiPanel.jsx`, `tanya-aiApi.js`, mock/tests, `web/src/shared/ui/AiQuestionContext.jsx`, `web/src/app/AppShell.jsx`; create `web/src/app/AiProductionReview.jsx` dan `AiProductionReview.test.jsx`; reuse `features/hitung/{hitungApi.js,PlanRowsEditor.jsx,SavePlanButton.jsx}`.

**Interfaces:** respons AI menambahkan `usulan?: {jenis:'hitung_produksi', produkId:string, jumlah:number, unit:'pcs'|'kg'}` dari filter domain yang telah dikenali, bukan dari parsing teks jawaban LLM. Produk ambigu/jumlah hilang meminta klarifikasi, tanpa usulan yang dapat disimpan. `AiQuestionContext` meneruskan `reviewProposal(usulan)` ke orkestrator app; fitur AI tidak mengimpor fitur Hitung.

- [ ] Tulis tes kontrak aditif: client lama tetap menerima jawaban biasa; usulan hanya muncul untuk produk/jumlah/unit sah, tidak pada jawaban resep/ditolak/gagal; tidak membawa resep atau instruksi endpoint arbitrer.
- [ ] Bangun usulan dari filter/ID existing dan validasi server; tidak mengubah kontrak classifier ML atau menambah model/SDK baru. Jika pemetaan belum lengkap, pengguna melengkapi pilihan dalam review, bukan AI menebak.
- [ ] `AiProductionReview` menampilkan editor draft + tanggal mulai dan memanggil `POST /hitung-produksi` untuk bahan/jadwal resmi. Tampilkan dampak: membuat rencana; stok baru bertambah setelah produksi ditandai selesai.
- [ ] Tombol `Ubah`, `Batal`, dan `Simpan rencana` berada pada satu kartu review. Meminta preview/hitung tidak menyimpan apa pun. Setelah edit, hasil hitung lama tidak bisa dikonfirmasi sampai hasil baru siap.
- [ ] Simpan melalui `POST /produksi` existing dengan body `{mulai,baris:[{produkId,rencana}]}` dan key stabil untuk retry payload yang sama. Extend `SavePlanButton` dengan callback `onSaved(produksi)` bila diperlukan untuk menampilkan kode; pertahankan caller Hitung existing. Perubahan draft menghasilkan key baru. Server bisnis tetap memvalidasi ulang seluruh payload.
- [ ] Setelah sukses, tampilkan kode produksi dan CTA detail/kalender, tandai draft selesai dan refresh cache pemilik. Retry tidak menggandakan rencana; history tidak menyediakan tombol konfirmasi lama yang dapat dieksekusi ulang. Gagal/conflict mempertahankan draft dan menampilkan alasan.
- [ ] Tes web: edit membatalkan preview, klik ganda, respons hilang/retry, success, error, history. Tes API/privasi existing tetap lulus; tes DB produksi membuktikan idempotensi. Capture kartu review/pending/sukses/error empat kombinasi.

**Batas rilis pertama:** rencana produksi dapat disimpan setelah konfirmasi. Usulan pesanan dapat diarahkan ke form existing pada paket berikutnya; pembayaran, kirim, koreksi, dan batal tidak diaktifkan sekaligus. Memperluas jenis aksi memerlukan kebutuhan dan gerbang transaksi masing-masing, bukan executor generik.

### Task 8: Gerbang akhir dan serah-terima bukti

**Files:** `e2e/tests/aksesibilitas.spec.js`, create `e2e/tests/visual-layout.spec.js`, `e2e/tests/ai-produksi.spec.js`; evidence dan manifest `docs/revisi-visual/`.

- [ ] Tambah assertion browser yang menangkap regresi: judul/tutup sejajar, header saat AI terbuka tidak overlap, label chart tidak bertabrakan, tanggal/aksi tidak patah, KPI HP tidak menyisakan baris setengah kosong. Gunakan fixture ramai, bukan hanya kosong.
- [ ] Perluas audit aksesibilitas ke drawer/AI, Produksi, Laporan, Perkiraan, serta seluruh tab Pengaturan pada375 dan1280 px kedua tema. Axe bukan pengganti inspeksi visual/keyboard.
- [ ] Jalankan `npm run check`, `npm run build -w web`, lalu `E2E_API_PORT=3102 E2E_WEB_PORT=5182 npm run test:e2e` dengan konfigurasi DB tes terverifikasi. Jangan menjalankan reset DB bersamaan. Laporkan output aktual, bukan hasil lama dari audit.
- [ ] Buka seluruh pasangan screenshot, catat selisih tersisa dan pemiliknya. Kesetaraan data harus dibedakan dari kesetaraan struktur. Jangan mengganti golden atau menaikkan tolerance agar tes lolos.
- [ ] Serahkan: perubahan per paket, sumber API, screenshot perbandingan, tes aktual, alur yang belum dibuktikan, gap metrik/layanan live, dan keputusan finansial yang masih menunggu. Tidak commit/push/deploy.

## Riset pendukung dan koreksi audit

- Google PAIR, review/approve automation: https://pair.withgoogle.com/guidebook-v2/patterns
- GOV.UK, check answers: https://design-system.service.gov.uk/patterns/check-answers/
- GOV.UK, label tombol sesuai aksi: https://design-system.service.gov.uk/components/button/
- W3C APG, dialog focus/Escape/return-focus: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
- Viewer24 screenshot audit: `/tmp/boja-audit-2026-12-20/index.html`. Viewer telah dicek memuat semua24 gambar; screenshot state drawer awal, AI awal, dan tabel ramai. Ini bukti baseline, bukan hasil perbaikan.
- Audit menarik klaim navbar HP harus lima label terlihat: override efektif mockup juga menggunakan pil dengan label aktif saja. Kontras tab Pengaturan harus diukur pada band aktual; pembacaan DOM hero saja tidak cukup.
- Integrasi Google Calendar pada mockup adalah simulasi. Tidak dimasukkan sebagai integrasi produksi yang dijanjikan oleh revisi visual.

## Pemeriksaan rencana

- Cakupan keluhan pengguna memiliki pemilik di Task1–7; bukti dan pemeriksaan akhir dimiliki Task0/8.
- API hitung yang dipakai adalah `/hitung-produksi`, bukan `/hitung`; endpoint simpan tetap `/produksi`.
- Tidak menambahkan cross-feature/module imports, library ikon, executor AI generik, data bisnis rekaan, atau perubahan riwayat finansial.
- Perubahan aturan pembulatan finansial masih memerlukan keputusan tersendiri; pekerjaan visual dan aksi rencana produksi dapat berjalan tanpa memutuskan aturan itu.
