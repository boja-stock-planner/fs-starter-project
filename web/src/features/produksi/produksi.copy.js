export const PRODUKSI_COPY = {
  eyebrow: 'Produksi',
  title: 'Jadwal dan riwayat produksi',
  calendarHint: 'Ketuk tanggal untuk lihat rincian atau menambah pesanan dan produksi.',
  scrollCalendarHint: 'Geser kalender untuk melihat semua hari.',
  listTitle: 'Daftar produksi',
  listSubtitle: 'Tidak bisa dihapus. Jumlah jadi yang beda dari rencana wajib diberi alasan.',
  emptyList: 'Belum ada produksi yang direncanakan.',
  emptyDayProduksi: 'Belum ada produksi pada tanggal ini.',
  missingSelesai: 'Selesai belum tersedia',
  holidayLabel: 'Hari libur',
  holidayDetail: 'Tanggal libur produksi yang tercatat di Pengaturan.',
  finishIntro: 'Isi jumlah produk yang benar-benar jadi dan layak kirim. Angka ini langsung masuk ke isi gudang.',
  alasanSelisihJadi: 'Ada jumlah yang beda dari rencana. Isi alasannya.',
};

export const WEEKDAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export const PRODUCTION_LABELS = {
  direncanakan: 'Direncanakan',
  dibuat: 'Sedang dibuat',
  selesai: 'Selesai',
  batal: 'Dibatalkan',
};

export const PRODUCTION_CHIP_CLASSES = {
  direncanakan: 'chip st-lebih',
  dibuat: 'chip st-perlu',
  selesai: 'chip st-aman',
  batal: 'chip st-belum',
};

export const CALENDAR_LEGEND_ITEMS = [
  ['direncanakan', 'Produksi direncanakan'],
  ['dibuat', 'Sedang dibuat'],
  ['selesai', 'Produksi selesai'],
  ['pesanan', 'Pesanan masuk'],
  ['prediksi', 'Kemungkinan pesan'],
  ['saran', 'Saran produksi'],
  ['libur', 'Libur'],
];
