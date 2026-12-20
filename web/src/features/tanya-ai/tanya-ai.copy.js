export const TANYA_AI_COPY = {
  title: 'Tanya AI',
  question: 'Contoh pertanyaan',
  action: 'Coba lagi',
  error: 'Tanya AI sedang tidak bisa menjawab.',
  close: 'Tutup',
  send: 'Kirim',
  placeholder: 'Tanya soal stok, perkiraan, produksi…',
  sourceNotice:
    'Membaca: perkiraan, isi gudang, riwayat pesanan, dan hitungan produksi di aplikasi ini. Pertanyaan resep dijawab langsung oleh aplikasi.',
  chatTab: 'Percakapan',
  historyTab: 'Riwayat',
  greeting:
    'Halo. Saya bisa menjelaskan angka di aplikasi ini: kenapa racikan perlu dibuat, perkiraan, bahan, atau pola pesanan. Saya tidak membuat angka sendiri.',
  typing: 'Menulis…',
  typingAria: 'AI sedang menulis',
  classificationPrefix: 'Golongan',
  aiDisclaimer: 'Hasil AI, bisa saja keliru.',
  sourcePrefix: 'Sumber',
  historyLoading: 'Memuat riwayat…',
  historyError: 'Riwayat Tanya AI gagal dimuat.',
  historyEmpty: 'Belum ada riwayat Tanya AI.',
  previousPage: 'Sebelumnya',
  nextPage: 'Berikutnya',
  pagePrefix: 'Halaman',
  reviewPlan: 'Tinjau rencana',
  proposalSavedPrefix: 'Rencana tersimpan',
};

export const INTENT_LABELS = {
  data_produksi: 'Saran produksi',
  data_perkiraan: 'Perkiraan pesanan',
  data_bisnis: 'Penjualan dan tagihan',
  cara_sop: 'Cara dan SOP',
  data_resep: 'Resep',
  luar: 'Di luar konteks',
};

export const GENERIC_SUGGESTIONS = {
  beranda: [
    'Racikan mana yang perlu dibuat sekarang?',
    'Racikan apa yang paling naik?',
    'Apa yang perlu diprioritaskan hari ini?',
  ],
  pesanan: [
    'Siapa yang belum lunas?',
    'Pesanan mana yang belum dikirim?',
  ],
  produksi: [
    'Kenapa jadwal selesainya tanggal itu?',
    'Produksi mana yang sedang berjalan?',
  ],
  hitung: [
    'Berapa kebutuhan bahan untuk rencana ini?',
    'Kenapa jadwal selesainya tanggal itu?',
  ],
  gudang: [
    'Racikan mana yang stoknya menipis?',
    'Racikan mana yang stoknya berlebih?',
  ],
  laporan: [
    'Racikan apa yang paling naik?',
    'Bagaimana pola pesanan terakhir?',
    'Siapa yang belum lunas?',
  ],
  perkiraan: [
    'Racikan apa yang paling naik?',
    'Seberapa bisa dipercaya perkiraan saat ini?',
  ],
  pengaturan: [
    'Angka pengaturan mana yang memengaruhi saran produksi?',
    'Bagaimana cara memperbarui data perkiraan?',
  ],
  catatan: [
    'Bagaimana cara mengoreksi nota dengan benar?',
    'Racikan mana yang perlu dibuat sekarang?',
  ],
  cara: [
    'Bagaimana cara mencatat pesanan baru?',
    'Data apa saja yang bisa dibaca Tanya AI?',
  ],
};
