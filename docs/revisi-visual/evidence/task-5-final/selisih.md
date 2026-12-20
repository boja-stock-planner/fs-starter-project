# Pemeriksaan Task 5

Capture fixture ramai: 28 PNG, laporan/perkiraan/lima tab pengaturan, 375 dan 1280 px, terang dan gelap. Harness melaporkan nol error dan nol endpoint tanpa fixture. Data acuan mockup berbeda dari fixture sehingga nilai tidak dibandingkan langsung.

Pemeriksaan manual sampel: laporan 1280 terang, resep 375 gelap, perkiraan 375 terang, kualitas 1280 gelap. Susunan laporan telah diubah sehingga riwayat berada di bawah grafik dan racikan terbanyak di kanan. Nilai perkiraan null diberi label belum tersedia. Tabel resep pada HP memerlukan scroll horizontal.

Selisih tersisa dari mockup: kartu temuan naratif dan metrik produksi versus terjual belum tersedia dari API; filter tanggal langsung tampil; grafik memakai 36 bulan fixture. Keadaan kosong/error dan drawer belum tercapture untuk semua tab, sehingga gerbang visual belum lengkap.

Pada tab daftar Pengaturan, tombol Tambah di mockup (`tabDaftar`) hanya menjalankan aksi contoh dan tidak menentukan bentuk form. Form tambah pemesan aplikasi ditampilkan inline dan telah dicapture pada `task-5-states/drawer-pemesan-*`.

Mockup membandingkan jumlah jadi dari produksi berstatus selesai dengan pesanan tidak batal pada November. Database menyimpan `produksi_baris.jadi` serta waktu aktual `produksi.selesai_pada`, tetapi migrasi tidak mengisi waktu aktual untuk produksi lama. Tanggal `produksi.selesai` adalah tanggal jadwal dan dapat kosong. Menggantinya diam-diam akan mencampur tanggal aktual dan jadwal. Angka tidak ditampilkan sampai periode dan penanganan produksi lama ditentukan. Narasi mockup juga menyebut penurunan disebabkan pemesan yang tidak memesan, tetapi data pesanan saja tidak membuktikan sebab tersebut.
