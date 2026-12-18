import { http, HttpResponse } from 'msw';

const STATUS_202 = 202;

export const perkiraanMocks = [
  http.get('/api/v1/perkiraan', () =>
    HttpResponse.json({
      data: {
        run: {
          id: '…',
          model: 'holt',
          waktu: '2026-12-13T02:00:00Z',
          dataSampai: '2026-12-12',
          wape: 0.21,
        },
        total: { perkiraan: 25000, bawah: 19300, atas: 32600 },
        produk: [
          {
            produkId: 'AL',
            nama: 'Rempah Pagi',
            perkiraan: 4500,
            bawah: 3000,
            atas: 6000,
            mae: 1300,
            tren: { arah: 'naik', persen: 50, label: 'naik dari biasanya' },
            status: 'ok',
          },
          {
            produkId: 'RP',
            nama: 'Raga Prima',
            perkiraan: null,
            status: 'data_kurang',
            pesan: 'Baru ada pesanan 1 bulan.',
          },
        ],
      },
      meta: { basi: false },
    }),
  ),
  http.get('/api/v1/perkiraan/:id', () =>
    HttpResponse.json({
      data: {
        produkId: 'AL',
        perkiraan: 4500,
        bawah: 3000,
        atas: 6000,
        mae: 1300,
        riwayat: [
          { bulan: '2026-07', sachet: 540 },
          { bulan: '2026-08', sachet: 1500 },
        ],
        uji: { bulan: '2026-11', diperkirakan: 3200, kenyataan: 6000 },
        alasan: [
          'Rata-rata 3 bulan terakhir 4.000 sachet',
          'November naik tajam (6.000)',
        ],
      },
    }),
  ),
  http.post('/api/v1/perkiraan/refresh', () =>
    HttpResponse.json(
      { data: { runId: '…', status: 'selesai', model: 'holt' } },
      { status: STATUS_202 },
    ),
  ),
];
