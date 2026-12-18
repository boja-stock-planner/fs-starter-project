import { http, HttpResponse } from 'msw';

const STATUS_201 = 201;

export const gudangMocks = [
  http.get('/api/v1/gudang', () => HttpResponse.json({"data":{"hitungTerakhir":"2026-12-14T16:10:00+07:00","sudahPernahDihitung":true,"produk":[{"produkId":"AL","nama":"Rempah Pagi","isi":800,"perHari":150,"cukupHari":5.3,"rincian":{"hitungRak":800,"produksiSelesai":0,"dikirim":0}}]}})),
  http.post('/api/v1/gudang/hitung-rak', () => HttpResponse.json({"data":{"hitungRakId":"…","selisih":[{"produkId":"AL","catatanSistem":950,"hitungan":800,"selisih":-150}]}}, { status: STATUS_201 })),
];
