import { http, HttpResponse } from 'msw';

const PLAN_VERBS = /\b(buat|buatkan|simpan|rencanakan|jadwalkan)\b/i;
const PLAN_NOUNS = /\b(rencana|jadwal|produksi)\b/i;
const MOCK_SKOR = 0.93;
const MOCK_LATENSI = 2140;
const MOCK_JUMLAH = 2500;

export const tanyaAiMocks = [
  http.get('/api/v1/ai/riwayat', () => HttpResponse.json({ data: [], meta: { page: 1, limit: 20, total: 0 } })),
  http.post('/api/v1/ai/tanya', async ({ request }) => {
    const body = await request.json().catch(() => ({}));
    const pertanyaan = body.pertanyaan ?? '';
    const isPlan = PLAN_VERBS.test(pertanyaan) && PLAN_NOUNS.test(pertanyaan);
    return HttpResponse.json({
      data: {
        id: 'mock-ai-1',
        intent: 'data_produksi',
        skor: MOCK_SKOR,
        status: 'ok',
        jawaban: isPlan
          ? 'Usulan rencana produksi Rempah Pagi 2.500 sachet siap ditinjau sebelum disimpan.'
          : 'Rempah Pagi perlu dibuat **2.500 sachet** karena:\n• Perkiraan 30 hari ±4.500 (naik dari biasanya)…',
        sumber: ['saran-produksi', 'pengaturan'],
        ...(isPlan && { usulan: { jenis: 'hitung_produksi', produkId: 'AL', jumlah: MOCK_JUMLAH, unit: 'pcs' } }),
        latensiMs: MOCK_LATENSI,
      },
    });
  }),
];
