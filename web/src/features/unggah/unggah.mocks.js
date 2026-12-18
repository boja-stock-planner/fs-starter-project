import { http, HttpResponse } from 'msw';

const STATUS_201 = 201;
const BARIS_PRODUK_TAK_DIKENAL = 44;

export const unggahMocks = [
  http.post('/api/v1/unggahan', () => HttpResponse.json({"data":{"unggahanId":"…","namaFile":"CashFlow.xlsx","sheet":"Dtl_Pesanan","rentang":{"dari":"2026-06-16","sampai":"2026-11-26"},"barisOk":312,"barisDilewati":7,"notaBaru":29,"notaSudahAda":0,"produkTakDikenal":[{"teks":"Racikan Utama Sagaa","baris":[BARIS_PRODUK_TAK_DIKENAL],"saran":"SA"}],"peringatan":[{"baris":120,"pesan":"Apron bukan produk, dilewati."}],"perkiraan":{"status":"diproses"}}}, { status: STATUS_201 })),
];
