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
function readPengaturan() {
  try { return JSON.parse(localStorage.getItem(PENGATURAN_KEY)) || pengaturanAwal; }
  catch { return pengaturanAwal; }
}

export const mockHandlers = [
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
  ...masterMocks, ...unggahMocks, ...perkiraanMocks, ...gudangMocks,
  ...berandaMocks, ...hitungMocks, ...laporanMocks, ...tanyaAiMocks,
];
