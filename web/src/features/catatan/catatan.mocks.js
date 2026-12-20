import { http, HttpResponse } from 'msw';

const catatanContoh = [{
  id: 'contoh-hitung-rak', waktu: '2026-12-16T02:00:00Z', bagian: 'Isi gudang',
  aksi: 'Hitung rak dicatat', ringkas: 'Rempah Pagi: 950 → 800 sachet',
  alasan: 'Hitungan fisik rak', oleh: 'admin',
}];
export const catatanMocks = [
  http.get('/api/v1/catatan', ({ request }) => {
    const bagian = new URL(request.url).searchParams.get('bagian');
    const catatan = catatanContoh.filter((baris) => !bagian || baris.bagian === bagian);
    return HttpResponse.json({ data: catatan, meta: { page: 1, limit: 20, total: catatan.length } });
  }),
];
