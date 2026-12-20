import { catatanMocks } from '../features/catatan/catatan.mocks.js';
import pengaturanAwal from './pengaturan.mock.json';
import { http, HttpResponse } from 'msw';
import { masterMocks } from '../features/master/master.mocks.js';
import { unggahMocks } from '../features/unggah/unggah.mocks.js';
import { perkiraanMocks } from '../features/perkiraan/perkiraan.mocks.js';
import { gudangMocks } from '../features/gudang/gudang.mocks.js';
import { berandaMocks } from '../features/beranda/beranda.mocks.js';
import { hitungMocks } from '../features/hitung/hitung.mocks.js';
import { laporanMocks } from '../features/laporan/laporan.mocks.js';
import { tanyaAiMocks } from '../features/tanya-ai/tanya-ai.mocks.js';

const akun = { id: 'admin', username: 'admin', role: 'admin' };
const PENGATURAN_KEY = 'boja-mock-pengaturan';
const CREATED_STATUS = 201;
const CONFLICT_STATUS = 409;
const BAD_REQUEST_STATUS = 400;
const mockProduksiRequests = new Map();
function readPengaturan() {
  try { return JSON.parse(localStorage.getItem(PENGATURAN_KEY)) || pengaturanAwal; }
  catch { return pengaturanAwal; }
}
async function handleMockCreateProduksi({ request }) {
  const kunci = request.headers.get('Idempotency-Key')?.trim();
  if (!kunci) return HttpResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'Idempotency-Key wajib diisi.' } }, { status: BAD_REQUEST_STATUS });
  const body = await request.json();
  const signature = JSON.stringify(body);
  const existing = mockProduksiRequests.get(kunci);
  if (existing) {
    if (existing.signature !== signature) return HttpResponse.json({ error: { code: 'CONFLICT', message: 'Kunci permintaan sudah dipakai untuk rencana produksi berbeda.' } }, { status: CONFLICT_STATUS });
    return HttpResponse.json({ data: existing.respons }, { status: CREATED_STATUS });
  }
  const respons = { id: `mock-pr-${mockProduksiRequests.size + 1}`, kode: `PR-2612-${mockProduksiRequests.size + 1}`, selesai: body.mulai, status: 'direncanakan' };
  mockProduksiRequests.set(kunci, { signature, respons });
  return HttpResponse.json({ data: respons }, { status: CREATED_STATUS });
}

export const mockHandlers = [
  http.get('/api/v1/produksi/kalender', () => HttpResponse.json({ data: { produksi: [], pesanan: [], prediksi: [], saran: [], hariKerja: pengaturanAwal.hariKerja, libur: pengaturanAwal.libur } })),
  http.post('/api/v1/produksi', handleMockCreateProduksi),
  http.get('/api/v1/laporan/ritme-produksi', () => HttpResponse.json({ data: { pilihan: [] } })),
  http.get('/api/v1/auth/saya', () => HttpResponse.json({ data: akun })),
  http.post('/api/v1/auth/masuk', () => HttpResponse.json({ data: akun })),
  http.post('/api/v1/auth/keluar', () => new HttpResponse(null, { status: 204 })),
  http.get('/api/v1/pengaturan', () => HttpResponse.json({ data: readPengaturan() })),
  http.patch('/api/v1/pengaturan', async ({ request }) => {
    const perubahan = await request.json();
    const pengaturan = { ...readPengaturan(), ...perubahan.nilai };
    localStorage.setItem(PENGATURAN_KEY, JSON.stringify(pengaturan));
    return HttpResponse.json({ data: pengaturan });
  }),
  ...catatanMocks, ...masterMocks, ...unggahMocks, ...perkiraanMocks, ...gudangMocks,
  ...berandaMocks, ...hitungMocks, ...laporanMocks, ...tanyaAiMocks,
];
