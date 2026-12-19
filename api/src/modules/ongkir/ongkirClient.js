import { HttpError } from '../../shared/httpError.js';

const PROVIDER_URL = 'https://rajaongkir.komerce.id/api/v1/';
const ONGKIR_TIMEOUT_MS = 10000;
const BAD_GATEWAY = 502;
const SERVICE_UNAVAILABLE = 503;
const MOCK_TUJUAN = [{ id: '501', nama: 'Padang, Sumatera Barat' }, { id: '502', nama: 'Bogor, Jawa Barat' }];
function providerError(status) {
  return Object.assign(new HttpError(BAD_GATEWAY, 'EXT_API_ERROR', 'Pencarian tujuan sedang tidak tersedia.'), { detail: { penyedia: status } });
}
function searchMockTujuan(cari, skenario) {
  if (skenario === 'kunci-salah') throw providerError(401);
  if (skenario === 'kuota-habis') throw providerError(429);
  return MOCK_TUJUAN.filter((tujuan) => tujuan.nama.toLowerCase().includes(cari.toLowerCase()));
}
async function readTujuan(response) {
  if (response.status === 404) return [];
  if (!response.ok) throw providerError(response.status);
  try {
    const payload = await response.json();
    if (!Array.isArray(payload.data) || !payload.data.every((tujuan) => tujuan.id != null && typeof tujuan.label === 'string')) throw new Error();
    return payload.data.map((tujuan) => ({ id: String(tujuan.id), nama: tujuan.label }));
  } catch { throw providerError(response.status); }
}
async function searchProviderTujuan(config, cari) {
  if (!config.ongkirApiKey) throw new HttpError(SERVICE_UNAVAILABLE, 'ONGKIR_DISABLED', 'Ongkir tidak aktif.');
  const url = new URL('destination/domestic-destination', PROVIDER_URL);
  url.searchParams.set('search', cari);
  let response;
  try { response = await fetch(url, { headers: { key: config.ongkirApiKey }, signal: AbortSignal.timeout(ONGKIR_TIMEOUT_MS) }); }
  catch { throw providerError(0); }
  return readTujuan(response);
}
export function createOngkirClient(config) {
  return { searchTujuan: (cari) => config.ongkirMode === 'mock' ? searchMockTujuan(cari, config.ongkirMockSkenario) : searchProviderTujuan(config, cari) };
}
