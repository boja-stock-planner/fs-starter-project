import { http, HttpResponse } from 'msw';

const STATUS_201 = 201;

export const masterMocks = [
  http.get('/api/v1/produk', () =>
    HttpResponse.json({
      data: [{ id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', harga: 2000, aktif: true }],
    }),
  ),
  http.post('/api/v1/produk', () =>
    HttpResponse.json({ data: { id: 'RP' } }, { status: STATUS_201 }),
  ),
  http.patch('/api/v1/produk/:id', () =>
    HttpResponse.json({
      data: { id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', harga: 2000, aktif: true },
    }),
  ),
  http.get('/api/v1/pemesan', () =>
    HttpResponse.json({
      data: [
        {
          id: '…uuid',
          kode: '2052',
          nama: 'Kedai Purnama',
          area: 'Palembang',
          tipe: 'mitra',
          tujuanOngkirId: '31555',
          tujuanOngkirNama: 'Palembang, Sumatera Selatan',
          aktif: true,
        },
      ],
    }),
  ),
  http.post('/api/v1/pemesan', async ({ request }) =>
    HttpResponse.json(
      {
        data: {
          id: '00000000-0000-4000-8000-000000000001',
          ...(await request.json()),
          aktif: true,
        },
      },
      { status: STATUS_201 },
    ),
  ),
  http.patch('/api/v1/pemesan/:id', async ({ params, request }) =>
    HttpResponse.json({
      data: { id: params.id, kode: '2052', ...(await request.json()), aktif: true },
    }),
  ),
  http.get('/api/v1/bahan', () => HttpResponse.json({ data: [] })),
  http.get('/api/v1/produk/:id/resep', () =>
    HttpResponse.json({
      data: {
        produkId: 'AL',
        satuan: 'gram/sachet',
        bahan: [
          { bahanId: '…', nama: 'Pinang', jumlah: 1.6, cara: 'giling' },
          { bahanId: '…', nama: 'Kayu manis', jumlah: 1, cara: 'luar' },
        ],
        totalGiling: 4,
        totalLuar: 1,
      },
    }),
  ),
  http.put('/api/v1/produk/:id/resep', () =>
    HttpResponse.json({
      data: {
        produkId: 'AL',
        satuan: 'gram/sachet',
        bahan: [
          { bahanId: '…', nama: 'Pinang', jumlah: 1.6, cara: 'giling' },
          { bahanId: '…', nama: 'Kayu manis', jumlah: 1, cara: 'luar' },
        ],
        totalGiling: 4,
        totalLuar: 1,
      },
    }),
  ),
];
