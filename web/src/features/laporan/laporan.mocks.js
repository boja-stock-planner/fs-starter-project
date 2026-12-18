import { http, HttpResponse } from 'msw';


export const laporanMocks = [
  http.get('/api/v1/laporan/ringkasan', () => HttpResponse.json({"data":{"kartu":{"omzetBulanIni":46500000,"omzetBanding":{"rata4Bulan":52000000,"persen":-11},"belumLunas":{"nominal":9800000,"notaTertua":"2026-11-21"},"uangDiGudang":43000000,"pemesanTerbesar":{"nama":"Kedai Purnama","porsi":0.41}},"perBulan":[{"bulan":"2026-07","sachet":11235,"omzet":39000000}]}})),
  http.get('/api/v1/laporan/pola-pemesan', () => HttpResponse.json({"data":[{"pemesanId":"…","nama":"Warung Lentera","jumlahNota":6,"jarakMin":18,"jarakMaks":33,"jarakRata":25,"terakhir":"2026-11-21","berikutnya":"2026-12-16","rataSachet":4200,"pola":"teratur"},{"nama":"Dumai","jumlahNota":1,"pola":"belum_ada"}]})),
];
