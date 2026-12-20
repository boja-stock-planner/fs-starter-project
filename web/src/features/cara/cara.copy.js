export const TUGAS =[
   {id:'T1',judul:'Lihat apa yang harus dibuat minggu ini',hal:'beranda',langkah:['Buka Beranda.','Baca kalimat paling atas.','Di "Perlu dibuat", tekan "Kenapa?" di racikan paling atas.'],cek:'Apakah urutannya masuk akal? Apakah alasannya bisa Anda jelaskan ulang ke tim produksi?'},
   {id:'T2',judul:'Hitung bahan untuk produksi kali ini',hal:'hitung',langkah:['Tekan "Hitung bahan & jadwal" di Beranda.','Ubah jumlah Original jadi 3.000.','Lihat daftar bahan dan tanggal selesai.','Tekan "Salin rencana untuk WA tim".'],cek:'Apakah ini bisa menggantikan hitungan yang biasa ditanyakan ke ChatGPT? Ada yang kurang?'},
   {id:'T3',judul:'Perbarui isi gudang',hal:'gudang',langkah:['Buka Isi gudang.','Ubah Bugar Vit jadi 500.','Tekan "Simpan hitungan", lalu kembali ke Beranda.'],cek:'Apakah Bugar Vit sekarang masuk "Perlu dibuat"? Apakah menghitung isi gudang tiap Senin itu realistis?'},
   {id:'T4',judul:'Lihat pola pesan Jambi',hal:'pola',langkah:['Buka Pola pesanan.','Pilih Pemesan: Jambi.','Lihat titik-titik dan baris "Berikutnya".'],cek:'Apakah jaraknya cocok dengan yang Anda rasakan?'},
   {id:'T5',judul:'Tanya AI',hal:'beranda',langkah:['Tekan "Tanya AI" di kanan atas.','Pilih "Kenapa Original harus dibuat…".','Coba ketik pertanyaan di luar urusan pabrik, mis. "resep rendang".'],cek:'Apakah jawabannya jelas dan angkanya sama dengan di layar? Apakah penolakannya sopan?'},
   {id:'T6',judul:'Unggah data pesanan',hal:'pengaturan',tab:'unggah',langkah:['Buka Pengaturan → Unggah data pesanan.','Pilih file CSV atau XLSX yang sesuai kolom yang diterima.','Periksa pratinjau dan peringatan sebelum menyimpan.'],cek:'Apakah pesan salahnya cukup jelas untuk memperbaiki file?'},
   {id:'T7',judul:'Catat pesanan dari WA',hal:'pesanan',langkah:['Buka Pesanan, tekan "Pesanan baru".','Pilih Batam 1, isi Areca Lanang 1.000 dan Saga 500.','Tekan "Simpan pesanan", lalu buka notanya.'],cek:'Apakah lebih cepat dari mengetik di spreadsheet? Apakah nota ini bisa menggantikan invoice yang sekarang?'},
   {id:'T8',judul:'Jalankan produksi sampai selesai',hal:'produksi',langkah:['Di Hitung produksi, tekan "Simpan jadi rencana produksi".','Di Produksi, tekan "Mulai dibuat", lalu "Tandai selesai".','Ubah satu jumlah "Jadi" lebih kecil, coba simpan tanpa alasan.','Buka Catatan perubahan.'],cek:'Apakah wajib alasan terasa wajar atau merepotkan? Apakah isi gudang bertambah sesuai?'},
  ];
export const ASUMSI =['Kemas maksimal ±2.500 sachet per hari','Giling ±30 kg bahan mentah per hari','Susut saat giling ±10%','Bahan luar kantong (kayu secang, kayu manis, daun kayu putih) tidak digiling','Sachet harus sudah dikirim maksimal 30 hari setelah jadi','Produksi 2× sebulan cocok untuk rumah produksi','Kemas bisa mulai sehari setelah giling pertama','Hari kerja Senin–Sabtu','Isi sachet 5 gram','[ASUMSI] Berat pengiriman 12 gram per sachet termasuk kemasan, menunggu konfirmasi','Kebutuhan kafe Boja belum perlu ikut diperkirakan'];

export const KEBIASAAN = [
  {
    "id": "0",
    "sebelum": "Pesanan masuk lewat chat WA, lalu diketik ke sheet Dtl_Pesanan",
    "aplikasi": "Pesanan → Pesanan baru (satu tabel, harga terisi sendiri)"
  },
  {
    "id": "1",
    "sebelum": "Buat invoice, kirim ke tim gudang",
    "aplikasi": "Lihat nota → Cetak / simpan PDF, kirim seperti biasa"
  },
  {
    "id": "2",
    "sebelum": "Tanya ChatGPT: bahan berapa kilo, giling berapa hari",
    "aplikasi": "Produksi → Rencana baru (rumus tetap, bukan tebakan)"
  },
  {
    "id": "3",
    "sebelum": "Kirim rencana kerja hari ini dan besok ke WA tim",
    "aplikasi": "Beranda → \"Hari ini & besok\", dan tombol Salin untuk WA tim"
  },
  {
    "id": "4",
    "sebelum": "Lihat rak untuk tahu sisa sachet",
    "aplikasi": "Isi gudang (otomatis dari catatan), hitung rak tiap Senin untuk mencocokkan"
  },
  {
    "id": "5",
    "sebelum": "Coret atau timpa angka di spreadsheet kalau salah",
    "aplikasi": "Koreksi dengan alasan; angka lama tetap ada di Catatan perubahan"
  },
  {
    "id": "6",
    "sebelum": "Rekap bulanan manual dari spreadsheet",
    "aplikasi": "Wawasan: omzet, belum lunas, stok tertahan, pola pemesan"
  }
];
