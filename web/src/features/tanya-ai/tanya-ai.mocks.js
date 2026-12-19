import { http, HttpResponse } from 'msw';


export const tanyaAiMocks = [
  http.get('/api/v1/ai/riwayat', () => HttpResponse.json({ data: [], meta: { page: 1, limit: 20, total: 0 } })),
  http.post('/api/v1/ai/tanya', () => HttpResponse.json({"data":{"id":"…","intent":"data_produksi","skor":0.93,"status":"ok","jawaban":"Rempah Pagi perlu dibuat **2.500 sachet** karena:\n• Perkiraan 30 hari ±4.500 (naik dari biasanya)…","sumber":["saran-produksi","pengaturan"],"latensiMs":2140}})),
];
