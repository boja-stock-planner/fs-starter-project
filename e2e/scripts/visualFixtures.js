const TANGGAL_ACUAN = '2026-12-16';
const BULAN_ACUAN = '2026-12';
const JUMLAH_BULAN_LAPORAN = 36;
const JUMLAH_PESANAN_RAMAI = 25;
const BATAS_HALAMAN_DEFAULT = 20;
const TAHUN_AWAL_LAPORAN = 2024;
const BULAN_PER_TAHUN = 12;
const TAHUN_HARI_PERKIRAAN_WAPE = 0.21;

const AKUN_ADMIN = {
  id: '00000000-0000-4000-8000-000000000001',
  username: 'admin',
  role: 'admin',
};

const PENGATURAN_BAKU = {
  gramPerSachet: 5,
  kemasPerHari: 2500,
  gilingKgPerHari: 30,
  susutGiling: 10,
  kirimHari: 14,
  masaSimpan: 30,
  cadangan: 10,
  jarakProduksi: 15,
  hariBikin: 4,
  hariKerja: [1, 2, 3, 4, 5, 6],
  libur: ['2026-12-25', '2027-01-01'],
  kotaAsalId: '152',
  kotaAsalNama: 'Jakarta Pusat',
};

const DAFTAR_PRODUK = [
  { id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', harga: 2000, aktif: true },
  { id: 'JA', nama: 'Jahe Hangat', jenis: 'sachet', harga: 2000, aktif: true },
  { id: 'KA', nama: 'Kunyit Asam', jenis: 'sachet', harga: 2000, aktif: true },
  { id: 'BR', nama: 'Beras Kencur', jenis: 'sachet', harga: 2500, aktif: true },
  { id: 'ST', nama: 'Sereh Telang', jenis: 'sachet', harga: 2200, aktif: true },
  { id: 'TM', nama: 'Temulawak Madu', jenis: 'sachet', harga: 2300, aktif: true },
  { id: 'RP', nama: 'Raga Prima', jenis: 'sachet', harga: 2500, aktif: true },
  { id: 'DT', nama: 'Detox Bubuk', jenis: 'kiloan', harga: 180000, aktif: true },
  { id: 'KR', nama: 'Kopi Rempah', jenis: 'kiloan', harga: 160501, aktif: true },
];

const DAFTAR_PEMESAN = [
  { id: '10000000-0000-4000-8000-000000000001', kode: '2052', nama: 'Kedai Purnama', area: 'Palembang', tipe: 'mitra', tujuanOngkirId: '31555', tujuanOngkirNama: 'Palembang, Sumatera Selatan', aktif: true },
  { id: '10000000-0000-4000-8000-000000000002', kode: '2081', nama: 'Kafe Rimba', area: 'Bandung', tipe: 'kafe', tujuanOngkirId: '23', tujuanOngkirNama: 'Bandung, Jawa Barat', aktif: true },
  { id: '10000000-0000-4000-8000-000000000003', kode: '2094', nama: 'Warung Lentera', area: 'Padang', tipe: 'mitra', tujuanOngkirId: '501', tujuanOngkirNama: 'Padang, Sumatera Barat', aktif: true },
  { id: '10000000-0000-4000-8000-000000000004', kode: '2103', nama: 'Rumah Teh Senja', area: 'Yogyakarta', tipe: 'kafe', tujuanOngkirId: '501', tujuanOngkirNama: 'Yogyakarta, DI Yogyakarta', aktif: true },
  { id: '10000000-0000-4000-8000-000000000005', kode: '2110', nama: 'Toko Sehat Dumai', area: 'Dumai', tipe: 'mitra', tujuanOngkirId: '120', tujuanOngkirNama: 'Dumai, Riau', aktif: true },
];

const DAFTAR_BAHAN = [
  { id: 'BH-01', nama: 'Jahe merah', jenis: 'giling' },
  { id: 'BH-02', nama: 'Pinang', jenis: 'giling' },
  { id: 'BH-03', nama: 'Kunyit kering', jenis: 'giling' },
  { id: 'BH-04', nama: 'Kayu manis', jenis: 'luar' },
  { id: 'BH-05', nama: 'Kayu secang', jenis: 'luar' },
  { id: 'BH-06', nama: 'Sachet foil', jenis: 'kemasan' },
];

const BARIS_NOTA_PANJANG = [
  { produkId: 'AL', nama: 'Rempah Pagi', qty: 1200, unit: 'sachet', harga: 2000 },
  { produkId: 'JA', nama: 'Jahe Hangat', qty: 800, unit: 'sachet', harga: 2000 },
  { produkId: 'KA', nama: 'Kunyit Asam', qty: 600, unit: 'sachet', harga: 2000 },
  { produkId: 'BR', nama: 'Beras Kencur', qty: 400, unit: 'sachet', harga: 2500 },
  { produkId: 'ST', nama: 'Sereh Telang', qty: 300, unit: 'sachet', harga: 2200 },
  { produkId: 'TM', nama: 'Temulawak Madu', qty: 250, unit: 'sachet', harga: 2300 },
  { produkId: 'DT', nama: 'Detox Bubuk', qty: 3, unit: 'kg', harga: 180000 },
];

function buildNotaPanjang() {
  return {
    id: '20000000-0000-4000-8000-000000000031',
    no: '031',
    tanggal: '2026-12-15',
    pemesan: { id: DAFTAR_PEMESAN[1].id, nama: DAFTAR_PEMESAN[1].nama, kode: DAFTAR_PEMESAN[1].kode },
    namaProduk: BARIS_NOTA_PANJANG.map((baris) => baris.nama),
    ringkas: 'Rempah Pagi 1.200, Jahe Hangat 800, Kunyit Asam 600, Beras Kencur 400, Sereh Telang 300, Temulawak Madu 250 · Detox Bubuk 3 kg',
    totalSachet: 3550,
    totalKg: 3,
    subtotal: 7975000,
    diskon: 250000,
    ongkir: 63000,
    kurir: 'JNE REG',
    total: 7788000,
    dibayar: 2500000,
    sisa: 5288000,
    statusKirim: 'baru',
    statusBayar: 'sebagian',
    revisi: 1,
    catatan: 'Kirim sebelum akhir pekan, pisahkan dus kiloan.',
    resi: null,
    baris: BARIS_NOTA_PANJANG,
    pembayaran: [
      { tanggal: '2026-12-15', nominal: 2500000, cara: 'transfer' },
    ],
  };
}

function buildNotaPecahan() {
  return {
    id: '20000000-0000-4000-8000-000000000030',
    no: '030',
    tanggal: '2026-12-14',
    pemesan: { id: DAFTAR_PEMESAN[0].id, nama: DAFTAR_PEMESAN[0].nama, kode: DAFTAR_PEMESAN[0].kode },
    namaProduk: ['Kopi Rempah', 'Rempah Pagi'],
    ringkas: 'Rempah Pagi 500 · Kopi Rempah 0,5 kg',
    totalSachet: 500,
    totalKg: 0.5,
    subtotal: 1080250.5,
    diskon: 0,
    ongkir: 24000,
    kurir: 'SiCepat REG',
    total: 1104250.5,
    dibayar: 0,
    sisa: 1104250.5,
    statusKirim: 'dikirim',
    statusBayar: 'belum',
    revisi: 0,
    catatan: 'Contoh nilai pecahan rupiah dari qty kiloan.',
    resi: 'SC-2612-9981',
    baris: [
      { produkId: 'AL', nama: 'Rempah Pagi', qty: 500, unit: 'sachet', harga: 2000 },
      { produkId: 'KR', nama: 'Kopi Rempah', qty: 0.5, unit: 'kg', harga: 160501 },
    ],
    pembayaran: [],
  };
}

function buildPesananLain(index) {
  const nomorUrut = JUMLAH_PESANAN_RAMAI - index;
  const nomorNota = String(nomorUrut).padStart(3, '0');
  const pemesan = DAFTAR_PEMESAN[index % DAFTAR_PEMESAN.length];
  const daftarStatusKirim = ['baru', 'dikirim', 'batal'];
  const daftarStatusBayar = ['belum', 'sebagian', 'lunas'];
  const statusKirim = daftarStatusKirim[index % daftarStatusKirim.length];
  const statusBayar = statusKirim === 'batal' ? 'belum' : daftarStatusBayar[index % daftarStatusBayar.length];
  const hari = String(Math.max(1, 16 - (index % 15))).padStart(2, '0');
  const bulan = index >= 15 ? '2026-11' : BULAN_ACUAN;
  const qtySachet = 500 + (index % 4) * 500;
  const subtotal = qtySachet * 2000;
  const ongkir = 32000;
  const total = subtotal + ongkir;
  const dibayar = statusBayar === 'lunas' ? total : statusBayar === 'sebagian' ? Math.round(total / 2) : 0;
  const pembayaran = dibayar > 0 ? [{ tanggal: `${bulan}-${hari}`, nominal: dibayar, cara: 'transfer' }] : [];

  return {
    id: `20000000-0000-4000-8000-0000000000${String(nomorUrut).padStart(2, '0')}`,
    no: nomorNota,
    tanggal: `${bulan}-${hari}`,
    pemesan: { id: pemesan.id, nama: pemesan.nama, kode: pemesan.kode },
    namaProduk: ['Rempah Pagi', 'Jahe Hangat'],
    ringkas: `Rempah Pagi ${qtySachet}`,
    totalSachet: qtySachet,
    totalKg: 0,
    subtotal,
    diskon: 0,
    ongkir,
    kurir: 'JNE REG',
    total,
    dibayar,
    sisa: Math.max(0, total - dibayar),
    statusKirim,
    statusBayar,
    revisi: 0,
    catatan: statusKirim === 'batal' ? 'Dibatalkan pemesan lewat WA.' : '',
    resi: statusKirim === 'dikirim' ? `JNE-2612-${nomorNota}` : null,
    baris: [{ produkId: 'AL', nama: 'Rempah Pagi', qty: qtySachet, unit: 'sachet', harga: 2000 }],
    pembayaran,
  };
}

function buildDaftarPesananRamai() {
  const daftar = [buildNotaPanjang(), buildNotaPecahan()];
  for (let index = 2; index < JUMLAH_PESANAN_RAMAI; index += 1) {
    daftar.push(buildPesananLain(index));
  }
  return daftar;
}

const DAFTAR_PRODUKSI_RAMAI = [
  {
    id: '30000000-0000-4000-8000-000000000001',
    kode: 'PR-2612-1',
    mulai: '2026-12-14',
    selesai: null,
    status: 'direncanakan',
    baris: [
      { produkId: 'AL', nama: 'Rempah Pagi', unit: 'sachet', rencana: 2500, jadi: null },
      { produkId: 'DT', nama: 'Detox Bubuk', unit: 'kg', rencana: 15, jadi: null },
    ],
    catatan: [{ id: 'cat-1', teks: 'Menunggu konfirmasi jadwal giling', oleh: 'admin' }],
  },
  {
    id: '30000000-0000-4000-8000-000000000002',
    kode: 'PR-2612-2',
    mulai: '2026-12-16',
    selesai: '2026-12-18',
    status: 'dibuat',
    baris: [
      { produkId: 'JA', nama: 'Jahe Hangat', unit: 'sachet', rencana: 1500, jadi: null },
      { produkId: 'KA', nama: 'Kunyit Asam', unit: 'sachet', rencana: 1000, jadi: null },
      { produkId: 'BR', nama: 'Beras Kencur', unit: 'sachet', rencana: 1000, jadi: null },
    ],
    catatan: [{ id: 'cat-2', teks: 'Shift pagi mulai kemas Jahe Hangat', oleh: 'admin' }],
  },
  {
    id: '30000000-0000-4000-8000-000000000003',
    kode: 'PR-2611-9',
    mulai: '2026-11-29',
    selesai: '2026-12-03',
    status: 'selesai',
    baris: [
      { produkId: 'AL', nama: 'Rempah Pagi', unit: 'sachet', rencana: 2000, jadi: 1950 },
    ],
    catatan: [],
  },
  {
    id: '30000000-0000-4000-8000-000000000004',
    kode: 'PR-2612-4',
    mulai: '2026-12-29',
    selesai: '2027-01-03',
    status: 'direncanakan',
    baris: [
      { produkId: 'ST', nama: 'Sereh Telang', unit: 'sachet', rencana: 1500, jadi: null },
    ],
    catatan: [],
  },
  {
    id: '30000000-0000-4000-8000-000000000005',
    kode: 'PR-2612-0',
    mulai: '2026-12-10',
    selesai: '2026-12-12',
    status: 'batal',
    baris: [
      { produkId: 'TM', nama: 'Temulawak Madu', unit: 'sachet', rencana: 1000, jadi: null },
    ],
    catatan: [{ id: 'cat-3', teks: 'Bahan baku temulawak belum datang', oleh: 'admin' }],
  },
];

const PRODUK_SARAN_RAMAI = [
  {
    produkId: 'AL',
    nama: 'Rempah Pagi',
    status: 'segera',
    isi: 800,
    perHari: 150,
    cukupHari: 5.3,
    dalamProses: 0,
    target: 3135,
    batasSimpan: 4500,
    perlu: 2500,
    mulaiPalingLambat: '2026-12-17',
    alasan: {
      perkiraan: 4500,
      tren: 'naik dari biasanya',
      langkah: [
        'Perkiraan 30 hari 4.500 -> +-150/hari',
        'Target aman 150 x (15 + 4) x 1,10 = 3.135',
        'Dikurangi isi gudang 800 -> 2.335, dibulatkan ke 500 -> 2.500',
      ],
    },
  },
  {
    produkId: 'ST',
    nama: 'Sereh Telang',
    status: 'segera',
    isi: 0,
    perHari: 60,
    cukupHari: 0,
    dalamProses: 0,
    target: 1254,
    batasSimpan: 1800,
    perlu: 1500,
    mulaiPalingLambat: '2026-12-16',
    alasan: {
      perkiraan: 1800,
      tren: 'stabil',
      langkah: [
        'Isi gudang 0 sachet, perlu segera dibuat.',
        'Target aman 1.254, dibulatkan ke 500 -> 1.500',
      ],
    },
  },
  {
    produkId: 'JA',
    nama: 'Jahe Hangat',
    status: 'perlu',
    isi: 1200,
    perHari: 120,
    cukupHari: 10,
    dalamProses: 1500,
    target: 2508,
    batasSimpan: 3600,
    perlu: 1500,
    mulaiPalingLambat: '2026-12-19',
    alasan: {
      perkiraan: 3600,
      tren: 'stabil',
      langkah: ['Perkiraan 30 hari 3.600 -> +-120/hari', 'Dikurangi isi gudang 1.200 -> 1.500'],
    },
  },
  {
    produkId: 'KA',
    nama: 'Kunyit Asam',
    status: 'aman',
    isi: 4200,
    perHari: 100,
    cukupHari: 42,
    dalamProses: 0,
    target: 2090,
    batasSimpan: 3000,
    perlu: 0,
    mulaiPalingLambat: null,
    alasan: { perkiraan: 3000, tren: 'stabil', langkah: ['Isi gudang cukup untuk 42 hari.'] },
  },
  {
    produkId: 'BR',
    nama: 'Beras Kencur',
    status: 'rencana',
    isi: 1500,
    perHari: 80,
    cukupHari: 18.7,
    dalamProses: 1000,
    target: 1672,
    batasSimpan: 2400,
    perlu: 0,
    mulaiPalingLambat: null,
    alasan: { perkiraan: 2400, tren: 'stabil', langkah: ['Sudah masuk rencana produksi berjalan.'] },
  },
  {
    produkId: 'TM',
    nama: 'Temulawak Madu',
    status: 'belum',
    isi: 500,
    perHari: null,
    cukupHari: null,
    dalamProses: 0,
    target: null,
    batasSimpan: null,
    perlu: null,
    mulaiPalingLambat: null,
    alasan: null,
  },
  {
    produkId: 'RP',
    nama: 'Raga Prima',
    status: 'belum-hitung',
    isi: null,
    perHari: null,
    cukupHari: null,
    dalamProses: 0,
    target: null,
    batasSimpan: null,
    perlu: null,
    mulaiPalingLambat: null,
    alasan: null,
  },
];

function buildBulanLaporanRamai() {
  const hasil = [];
  for (let offset = 0; offset < JUMLAH_BULAN_LAPORAN; offset += 1) {
    const tahun = TAHUN_AWAL_LAPORAN + Math.floor(offset / BULAN_PER_TAHUN);
    const bulanAngka = (offset % BULAN_PER_TAHUN) + 1;
    const bulan = `${tahun}-${String(bulanAngka).padStart(2, '0')}`;
    const sachet = 9000 + ((offset * 730) % 6500);
    const kg = 12 + (offset % 10) * 2;
    const omzet = sachet * 2100 + kg * 170000;
    hasil.push({ bulan, sachet, kg, omzet });
  }
  return hasil;
}

const POLA_PEMESAN_RAMAI = [
  { pemesanId: DAFTAR_PEMESAN[2].id, nama: 'Warung Lentera', jumlahNota: 6, jarakMin: 18, jarakMaks: 33, jarakRata: 25, terakhir: '2026-11-23', berikutnya: '2026-12-18', rataSachet: 4200, pola: 'teratur' },
  { pemesanId: DAFTAR_PEMESAN[0].id, nama: 'Kedai Purnama', jumlahNota: 9, jarakMin: 14, jarakMaks: 22, jarakRata: 18, terakhir: '2026-12-04', berikutnya: '2026-12-22', rataSachet: 3500, pola: 'teratur' },
  { pemesanId: DAFTAR_PEMESAN[1].id, nama: 'Kafe Rimba', jumlahNota: 5, jarakMin: 20, jarakMaks: 30, jarakRata: 24, terakhir: '2026-12-08', berikutnya: '2027-01-01', rataSachet: 2800, pola: 'teratur' },
  { pemesanId: DAFTAR_PEMESAN[4].id, nama: 'Toko Sehat Dumai', jumlahNota: 1, pola: 'belum_ada' },
];

const PERKIRAAN_RAMAI = {
  data: {
    run: { id: 'run-2612-1', model: 'holt', waktu: '2026-12-13T02:00:00Z', dataSampai: '2026-12-12', wape: TAHUN_HARI_PERKIRAAN_WAPE },
    total: { perkiraan: 25000, bawah: 19300, atas: 32600 },
    produk: [
      { produkId: 'AL', nama: 'Rempah Pagi', perkiraan: 4500, bawah: 3000, atas: 6000, mae: 1300, tren: { arah: 'naik', persen: 50, label: 'naik dari biasanya' }, status: 'ok' },
      { produkId: 'JA', nama: 'Jahe Hangat', perkiraan: 3600, bawah: 2700, atas: 4500, mae: 820, tren: { arah: 'stabil', persen: 4, label: 'stabil' }, status: 'ok' },
      { produkId: 'KA', nama: 'Kunyit Asam', perkiraan: 3000, bawah: null, atas: null, mae: null, tren: { arah: 'stabil', persen: 0, label: 'stabil' }, status: 'ok' },
      { produkId: 'ST', nama: 'Sereh Telang', perkiraan: 0, bawah: 0, atas: 0, mae: 0, tren: { arah: 'turun', persen: -100, label: 'belum ada pesanan baru' }, status: 'ok' },
      { produkId: 'RP', nama: 'Raga Prima', perkiraan: null, status: 'data_kurang', pesan: 'Baru ada pesanan 1 bulan.' },
    ],
  },
  meta: { basi: false },
};

const CATATAN_RAMAI = [
  { id: 'cat-01', waktu: '2026-12-16T01:45:00Z', bagian: 'Isi gudang', aksi: 'Hitung rak dicatat', ringkas: 'Rempah Pagi: 950 -> 800 sachet', alasan: 'Hitungan fisik rak', oleh: 'admin' },
  { id: 'cat-02', waktu: '2026-12-15T09:10:00Z', bagian: 'Pesanan', aksi: 'Nota dikoreksi', ringkas: 'Nota 031: Rempah Pagi 1.000 -> 1.200', alasan: 'Tambahan permintaan WA', oleh: 'admin' },
  { id: 'cat-03', waktu: '2026-12-14T06:20:00Z', bagian: 'Produksi', aksi: 'Rencana dibatalkan', ringkas: 'PR-2612-0 dibatalkan', alasan: 'Bahan baku temulawak belum datang', oleh: 'admin' },
  { id: 'cat-04', waktu: '2026-12-12T04:00:00Z', bagian: 'Pengaturan', aksi: 'Libur ditambahkan', ringkas: 'Tambah libur 2026-12-25', alasan: 'Libur nasional', oleh: 'admin' },
];

function filterPesanan(daftar, searchParams) {
  const kirim = searchParams.get('kirim');
  const bayar = searchParams.get('bayar');
  const pemesanId = searchParams.get('pemesanId');
  const dari = searchParams.get('dari');
  const sampai = searchParams.get('sampai');

  return daftar.filter((row) => {
    if (kirim && row.statusKirim !== kirim) return false;
    if (bayar === 'belum-lunas' && row.statusBayar === 'lunas') return false;
    if (bayar && bayar !== 'belum-lunas' && row.statusBayar !== bayar) return false;
    if (pemesanId && row.pemesan.id !== pemesanId) return false;
    if (dari && row.tanggal < dari) return false;
    if (sampai && row.tanggal > sampai) return false;
    return true;
  });
}

function paginateList(rows, searchParams) {
  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const limit = Math.max(1, Number(searchParams.get('limit') || BATAS_HALAMAN_DEFAULT));
  const start = (page - 1) * limit;
  return { page, limit, slice: rows.slice(start, start + limit) };
}

function matchCalendarMonth(produksi, bulan) {
  return produksi.filter((row) => {
    const startMonth = row.mulai.slice(0, 7);
    const endMonth = (row.selesai ?? row.mulai).slice(0, 7);
    return startMonth <= bulan && endMonth >= bulan;
  });
}

function buildRamaiHandlers() {
  const daftarPesanan = buildDaftarPesananRamai();
  const bulanLaporan = buildBulanLaporanRamai();

  return {
    getAuthSaya: () => ({ status: 200, body: { data: AKUN_ADMIN } }),
    postAuthMasuk: () => ({ status: 200, body: { data: AKUN_ADMIN } }),
    postAuthKeluar: () => ({ status: 204, body: null }),
    getPengaturan: () => ({ status: 200, body: { data: PENGATURAN_BAKU } }),
    patchPengaturan: () => ({ status: 200, body: { data: PENGATURAN_BAKU } }),
    getProduk: () => ({ status: 200, body: { data: DAFTAR_PRODUK } }),
    getPemesan: () => ({ status: 200, body: { data: DAFTAR_PEMESAN } }),
    getBahan: () => ({ status: 200, body: { data: DAFTAR_BAHAN } }),
    getResep: (produkId) => ({
      status: 200,
      body: {
        data: {
          produkId,
          satuan: 'gram/sachet',
          bahan: [
            { bahanId: 'BH-01', nama: 'Jahe merah', jumlah: 2.5, cara: 'giling' },
            { bahanId: 'BH-02', nama: 'Pinang', jumlah: 1.5, cara: 'giling' },
            { bahanId: 'BH-04', nama: 'Kayu manis', jumlah: 1.0, cara: 'luar' },
          ],
          totalGiling: 4.0,
          totalLuar: 1.0,
        },
      },
    }),
    getPesananRingkasan: () => ({
      status: 200,
      body: {
        data: {
          belumDikirim: { jumlahNota: 8 },
          belumLunas: { jumlahNota: 15, nominal: 24850000 },
          bulanIni: { bulan: BULAN_ACUAN, jumlahNota: 16, nominal: 58450000 },
        },
      },
    }),
    getPesananList: (searchParams) => {
      const filtered = filterPesanan(daftarPesanan, searchParams);
      const { limit, slice } = paginateList(filtered, searchParams);
      const jumlahNilai = filtered.reduce((sum, row) => sum + row.total, 0);
      return {
        status: 200,
        body: {
          data: slice,
          meta: { page: Number(searchParams.get('page') || 1), limit, total: filtered.length, jumlahNilai },
        },
      };
    },
    getPesananDetail: (id) => {
      const found = daftarPesanan.find((row) => row.id === id) || daftarPesanan[0];
      return { status: 200, body: { data: found } };
    },
    postPesanan: () => ({
      status: 201,
      body: { data: { id: '20000000-0000-4000-8000-000000000099', no: '032', subtotal: 2000000, diskon: 0, ongkir: 32000, total: 2032000, cekStok: [] } },
    }),
    postProduksi: () => ({
      status: 201,
      body: {
        data: {
          id: '30000000-0000-4000-8000-000000000088',
          kode: 'PR-2612-88',
          mulai: '2026-12-17',
          selesai: '2026-12-19',
          status: 'direncanakan',
          baris: [{ produkId: 'AL', nama: 'Rempah Pagi', unit: 'sachet', rencana: 2500, jadi: null }],
        },
      },
    }),
    getProduksi: (searchParams) => {
      const bulan = searchParams.get('bulan') || BULAN_ACUAN;
      return { status: 200, body: { data: matchCalendarMonth(DAFTAR_PRODUKSI_RAMAI, bulan) } };
    },
    getKalender: (searchParams) => {
      const bulan = searchParams.get('bulan') || BULAN_ACUAN;
      return {
        status: 200,
        body: {
          data: {
            bulan,
            tanggal: TANGGAL_ACUAN,
            produksi: matchCalendarMonth(DAFTAR_PRODUKSI_RAMAI, bulan),
            pesanan: [
              { id: daftarPesanan[0].id, no: daftarPesanan[0].no, tanggal: '2026-12-16', pemesan: { nama: daftarPesanan[0].pemesan.nama } },
              { id: daftarPesanan[1].id, no: daftarPesanan[1].no, tanggal: '2026-12-18', pemesan: { nama: daftarPesanan[1].pemesan.nama } },
            ],
            prediksi: [
              { pemesanId: DAFTAR_PEMESAN[2].id, nama: 'Warung Lentera', tanggal: '2026-12-18' },
              { pemesanId: DAFTAR_PEMESAN[0].id, nama: 'Kedai Purnama', tanggal: '2026-12-22' },
            ],
            saran: [
              { produkId: 'AL', nama: 'Rempah Pagi', tanggal: '2026-12-17', perlu: 2500 },
              { produkId: 'JA', nama: 'Jahe Hangat', tanggal: '2026-12-19', perlu: 1500 },
            ],
            hariKerja: PENGATURAN_BAKU.hariKerja,
            libur: PENGATURAN_BAKU.libur,
          },
        },
      };
    },
    getGudang: () => ({
      status: 200,
      body: {
        data: {
          hitungTerakhir: '2026-12-14T16:10:00+07:00',
          sudahPernahDihitung: true,
          produk: PRODUK_SARAN_RAMAI.filter((item) => item.isi !== null).map((item) => ({
            produkId: item.produkId,
            nama: item.nama,
            isi: item.isi,
            perHari: item.perHari,
            cukupHari: item.cukupHari,
            rincian: { hitungRak: item.isi, produksiSelesai: 0, dikirim: 0 },
          })),
        },
      },
    }),
    getSaranProduksi: () => ({
      status: 200,
      body: {
        data: {
          tanggal: TANGGAL_ACUAN,
          ringkasan: '2 racikan segera dibuat, 1 racikan perlu dibuat. Rempah Pagi paling mendesak.',
          produk: PRODUK_SARAN_RAMAI,
        },
        meta: { perkiraanRun: '2026-12-13', hitungRakTerakhir: '2026-12-14' },
      },
    }),
    postHitungProduksi: () => ({
      status: 200,
      body: {
        data: {
          totalSachet: 4000,
          bubukKg: 20,
          mentahKg: 22.2,
          giling: [{ nama: 'Jahe merah', bubukKg: 10, mentahKg: 11.1 }],
          luar: [{ nama: 'Kayu manis', kg: 4 }],
          kemasan: [{ nama: 'Sachet foil', jumlah: 4000 }],
          jadwal: {
            hariGiling: 1,
            hariKemas: 2,
            mulai: '2026-12-17',
            selesai: '2026-12-19',
            sampaiTujuan: '2027-01-02',
            hari: [
              { tanggal: '2026-12-17', kerja: ['Giling bahan'] },
              { tanggal: '2026-12-18', kerja: ['Kemas 2.500 sachet'] },
              { tanggal: '2026-12-19', kerja: ['Kemas 1.500 sachet'] },
            ],
          },
          peringatan: [],
          teksWa: 'Rencana produksi 17-19 Des: Rempah Pagi 2.500, Jahe Hangat 1.500.',
        },
      },
    }),
    getLaporanRingkasan: () => ({
      status: 200,
      body: {
        data: {
          kartu: {
            omzetBulanIni: 58450000,
            omzetBanding: { rata4Bulan: 52000000, persen: 12 },
            belumLunas: { nominal: 24850000, notaTertua: '2026-11-21' },
            uangDiGudang: 43000000,
            pemesanTerbesar: { nama: 'Kedai Purnama', porsi: 0.38 },
          },
          ringkasan: { qty: 412500, nilaiPesanan: 985000000, jumlahNota: 196, rataPerNota: 5025510 },
          perBulan: bulanLaporan,
        },
      },
    }),
    getLaporanProdukTeratas: () => ({
      status: 200,
      body: {
        data: [
          { produkId: 'AL', nama: 'Rempah Pagi', qty: 14500, unit: 'sachet' },
          { produkId: 'JA', nama: 'Jahe Hangat', qty: 11200, unit: 'sachet' },
          { produkId: 'KA', nama: 'Kunyit Asam', qty: 8400, unit: 'sachet' },
        ],
      },
    }),
    getLaporanRitmeProduksi: () => ({
      status: 200,
      body: {
        data: {
          total30Hari: 12000,
          unit: 'sachet',
          pilihan: [
            { kali: 1, perKali: 12000, hariKemas: 5, umur: 15, disarankan: false },
            { kali: 2, perKali: 6000, hariKemas: 3, umur: 8, disarankan: true },
          ],
        },
      },
    }),
    getLaporanPolaPemesan: () => ({ status: 200, body: { data: POLA_PEMESAN_RAMAI } }),
    getPerkiraan: () => ({ status: 200, body: PERKIRAAN_RAMAI }),
    getPerkiraanDetail: (id) => ({
      status: 200,
      body: {
        data: {
          produkId: id,
          nama: DAFTAR_PRODUK.find((row) => row.id === id)?.nama || 'Rempah Pagi',
          perkiraan: 4500,
          bawah: 3000,
          atas: 6000,
          mae: 1300,
          riwayat: [
            { bulan: '2026-09', sachet: 3200 },
            { bulan: '2026-10', sachet: 4100 },
            { bulan: '2026-11', sachet: 5800 },
          ],
          uji: { bulan: '2026-11', diperkirakan: 4200, kenyataan: 5800 },
          alasan: ['Rata-rata 3 bulan terakhir 4.367 sachet', 'November naik dari bulan sebelumnya'],
        },
      },
    }),
    getCatatan: (searchParams) => {
      const bagian = searchParams.get('bagian');
      const filtered = CATATAN_RAMAI.filter((row) => !bagian || row.bagian === bagian);
      return { status: 200, body: { data: filtered, meta: { page: 1, limit: BATAS_HALAMAN_DEFAULT, total: filtered.length } } };
    },
    getAiRiwayat: () => ({
      status: 200,
      body: {
        data: [
          {
            id: 'ai-hist-1',
            pertanyaan: 'Kenapa Rempah Pagi harus dibuat?',
            intent: 'data_produksi',
            jawaban: 'Isi gudang tinggal 800 sachet (cukup sekitar 5 hari), sedangkan perkiraan 30 hari 4.500 sachet.',
            sumber: ['saran-produksi', 'pengaturan'],
          },
        ],
        meta: { page: 1, limit: BATAS_HALAMAN_DEFAULT, total: 1 },
      },
    }),
    postAiTanya: () => ({
      status: 200,
      body: {
        data: {
          id: 'ai-resp-1',
          intent: 'data_produksi',
          skor: 0.94,
          status: 'ok',
          jawaban: 'Rempah Pagi perlu dibuat 2.500 sachet karena stok rak tersisa 800 sachet dan perkiraan permintaan 30 hari adalah 4.500 sachet.',
          sumber: ['saran-produksi', 'pengaturan'],
        },
      },
    }),
    getOngkirTujuan: () => ({
      status: 200,
      body: {
        data: [
          { id: '31555', nama: 'Palembang, Sumatera Selatan' },
          { id: '23', nama: 'Bandung, Jawa Barat' },
          { id: '501', nama: 'Padang, Sumatera Barat' },
        ],
      },
    }),
    postOngkirBerat: () => ({ status: 200, body: { data: { beratGram: 5500 } } }),
    getOngkir: () => ({
      status: 200,
      body: { data: [{ kurir: 'JNE', layanan: 'REG', estimasi: '2-3 hari', harga: 63000 }] },
    }),
  };
}

function buildKosongHandlers() {
  const ramai = buildRamaiHandlers();
  return {
    ...ramai,
    getProduk: () => ({ status: 200, body: { data: [] } }),
    getPemesan: () => ({ status: 200, body: { data: [] } }),
    getBahan: () => ({ status: 200, body: { data: [] } }),
    getPesananRingkasan: () => ({
      status: 200,
      body: {
        data: {
          belumDikirim: { jumlahNota: 0 },
          belumLunas: { jumlahNota: 0, nominal: 0 },
          bulanIni: { bulan: BULAN_ACUAN, jumlahNota: 0, nominal: 0 },
        },
      },
    }),
    getPesananList: () => ({ status: 200, body: { data: [], meta: { page: 1, limit: BATAS_HALAMAN_DEFAULT, total: 0, jumlahNilai: 0 } } }),
    getProduksi: () => ({ status: 200, body: { data: [] } }),
    getKalender: (searchParams) => ({
      status: 200,
      body: {
        data: {
          bulan: searchParams.get('bulan') || BULAN_ACUAN,
          tanggal: TANGGAL_ACUAN,
          produksi: [],
          pesanan: [],
          prediksi: [],
          saran: [],
          hariKerja: PENGATURAN_BAKU.hariKerja,
          libur: [],
        },
      },
    }),
    getGudang: () => ({ status: 200, body: { data: { hitungTerakhir: null, sudahPernahDihitung: false, produk: [] } } }),
    getSaranProduksi: () => ({
      status: 200,
      body: { data: { tanggal: TANGGAL_ACUAN, ringkasan: 'Belum ada saran produksi.', produk: [] }, meta: {} },
    }),
    getLaporanRingkasan: () => ({
      status: 200,
      body: { data: { kartu: { omzetBulanIni: 0, omzetBanding: null, belumLunas: { nominal: 0, notaTertua: null }, uangDiGudang: 0, pemesanTerbesar: null }, ringkasan: { qty: 0, nilaiPesanan: 0, jumlahNota: 0, rataPerNota: null }, perBulan: [] } },
    }),
    getLaporanProdukTeratas: () => ({ status: 200, body: { data: [] } }),
    getLaporanRitmeProduksi: () => ({ status: 200, body: { data: { total30Hari: 0, unit: 'sachet', pilihan: [] } } }),
    getLaporanPolaPemesan: () => ({ status: 200, body: { data: [] } }),
    getPerkiraan: () => ({ status: 200, body: { data: { run: null, total: null, produk: [] }, meta: { basi: false } } }),
    getCatatan: () => ({ status: 200, body: { data: [], meta: { page: 1, limit: BATAS_HALAMAN_DEFAULT, total: 0 } } }),
    getAiRiwayat: () => ({ status: 200, body: { data: [], meta: { page: 1, limit: BATAS_HALAMAN_DEFAULT, total: 0 } } }),
  };
}

export function createFixtureResponder(fixtureName, overrides = {}) {
  const baseHandlers = fixtureName === 'kosong' ? buildKosongHandlers() : buildRamaiHandlers();
  const handlers = { ...baseHandlers, ...overrides };

  return function resolveApiResponse(method, pathname, searchParams) {
    if (method === 'GET' && pathname === '/api/v1/auth/saya') return handlers.getAuthSaya();
    if (method === 'POST' && pathname === '/api/v1/auth/masuk') return handlers.postAuthMasuk();
    if (method === 'POST' && pathname === '/api/v1/auth/keluar') return handlers.postAuthKeluar();
    if (method === 'GET' && pathname === '/api/v1/pengaturan') return handlers.getPengaturan();
    if (method === 'PATCH' && pathname === '/api/v1/pengaturan') return handlers.patchPengaturan();
    if (method === 'GET' && pathname === '/api/v1/produk') return handlers.getProduk();
    if (method === 'GET' && pathname === '/api/v1/pemesan') return handlers.getPemesan();
    if (method === 'GET' && pathname === '/api/v1/bahan') return handlers.getBahan();
    if (method === 'GET' && pathname.startsWith('/api/v1/produk/') && pathname.endsWith('/resep')) {
      const segments = pathname.split('/');
      return handlers.getResep(segments[4]);
    }
    if (method === 'GET' && pathname === '/api/v1/pesanan/ringkasan') return handlers.getPesananRingkasan();
    if (method === 'GET' && pathname === '/api/v1/pesanan') return handlers.getPesananList(searchParams);
    if (method === 'POST' && pathname === '/api/v1/pesanan') return handlers.postPesanan();
    if (method === 'GET' && pathname.startsWith('/api/v1/pesanan/')) {
      const orderId = pathname.split('/')[4];
      return handlers.getPesananDetail(orderId);
    }
    if (method === 'GET' && pathname === '/api/v1/produksi/kalender') return handlers.getKalender(searchParams);
    if (method === 'POST' && pathname === '/api/v1/produksi') return handlers.postProduksi();
    if (method === 'GET' && pathname === '/api/v1/produksi') return handlers.getProduksi(searchParams);
    if (method === 'GET' && pathname === '/api/v1/gudang') return handlers.getGudang();
    if (method === 'GET' && pathname === '/api/v1/saran-produksi') return handlers.getSaranProduksi();
    if (method === 'POST' && pathname === '/api/v1/hitung-produksi') return handlers.postHitungProduksi();
    if (method === 'GET' && pathname === '/api/v1/laporan/ringkasan') return handlers.getLaporanRingkasan();
    if (method === 'GET' && pathname === '/api/v1/laporan/produk-teratas') return handlers.getLaporanProdukTeratas();
    if (method === 'GET' && pathname === '/api/v1/laporan/ritme-produksi') return handlers.getLaporanRitmeProduksi();
    if (method === 'GET' && pathname === '/api/v1/laporan/pola-pemesan') return handlers.getLaporanPolaPemesan();
    if (method === 'GET' && pathname === '/api/v1/perkiraan') return handlers.getPerkiraan();
    if (method === 'GET' && pathname.startsWith('/api/v1/perkiraan/')) {
      return handlers.getPerkiraanDetail(decodeURIComponent(pathname.split('/')[4]));
    }
    if (method === 'GET' && pathname === '/api/v1/catatan') return handlers.getCatatan(searchParams);
    if (method === 'GET' && pathname === '/api/v1/ai/riwayat') return handlers.getAiRiwayat();
    if (method === 'POST' && pathname === '/api/v1/ai/tanya') return handlers.postAiTanya();
    if (method === 'GET' && pathname === '/api/v1/ongkir/tujuan') return handlers.getOngkirTujuan();
    if (method === 'POST' && pathname === '/api/v1/ongkir/berat') return handlers.postOngkirBerat();
    if (method === 'GET' && pathname === '/api/v1/ongkir') return handlers.getOngkir();
    return null;
  };
}
