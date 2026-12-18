import { http, HttpResponse } from 'msw';

export const berandaMocks = [
  http.get('/api/v1/saran-produksi', () =>
    HttpResponse.json({
      data: {
        tanggal: '2026-12-16',
        ringkasan:
          '3 racikan perlu dibuat, Rempah Pagi paling mendesak (mulai paling lambat Jum, 18 Des).',
        produk: [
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
                'Perkiraan 30 hari 4.500 → ±150/hari',
                'Target aman 150 × (15 + 4) × 1,10 = 3.135',
                'Dikurangi isi gudang 800 → 2.335, dibulatkan ke 500 → 2.500',
              ],
            },
          },
        ],
      },
      meta: { perkiraanRun: '2026-12-13', hitungRakTerakhir: '2026-12-14' },
    }),
  ),
];
