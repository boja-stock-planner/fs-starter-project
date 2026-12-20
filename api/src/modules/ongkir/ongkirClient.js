import { HttpError } from '../../shared/httpError.js';
import { GRAM_PER_KG } from './ongkir.rules.js';

const PROVIDER_URL = 'https://rajaongkir.komerce.id/api/v1/';
const ONGKIR_TIMEOUT_MS = 10000;
const BAD_GATEWAY = 502;
const SERVICE_UNAVAILABLE = 503;
const MOCK_JNE_PER_KG = 17000;
const MOCK_JNT_PER_KG = 15000;
const TARIF_ERROR = 'Tarif kurir sedang tidak bisa diambil. Isi ongkir manual.';
const MOCK_TUJUAN = [{ id: '501', nama: 'Padang, Sumatera Barat' }, { id: '502', nama: 'Bogor, Jawa Barat' }];
function providerError(status, message = 'Pencarian tujuan sedang tidak tersedia.') {
  return Object.assign(new HttpError(BAD_GATEWAY, 'EXT_API_ERROR', message), { detail: { penyedia: status } });
}
function checkMockScenario(skenario, message) {
  if (skenario === 'kunci-salah') throw providerError(401, message);
  if (skenario === 'kuota-habis') throw providerError(429, message);
}
function searchMockTujuan(cari, skenario) {
  checkMockScenario(skenario);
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
function assertOngkirEnabled(config) {
  if (config.ongkirMode !== 'mock' && !config.ongkirApiKey) throw new HttpError(SERVICE_UNAVAILABLE, 'ONGKIR_DISABLED', 'Ongkir tidak aktif. Isi ongkir manual.');
}
async function fetchProvider(config, url, { message, ...options }) {
  assertOngkirEnabled(config);
  let response;
  try { response = await fetch(url, { ...options, headers: { key: config.ongkirApiKey, ...options.headers }, signal: AbortSignal.timeout(ONGKIR_TIMEOUT_MS) }); }
  catch { throw providerError(0, message); }
  return response;
}
async function searchProviderTujuan(config, cari) {
  const url = new URL('destination/domestic-destination', PROVIDER_URL);
  url.searchParams.set('search', cari);
  const response = await fetchProvider(config, url, {});
  return readTujuan(response);
}
function mockTarif({ beratGram }, skenario) {
  checkMockScenario(skenario, TARIF_ERROR);
  const beratKg = beratGram / GRAM_PER_KG;
  return [{ kurir: 'jne', layanan: 'REG', nama: 'JNE REG', biaya: beratKg * MOCK_JNE_PER_KG, estimasi: '2–3 hari' }, { kurir: 'jnt', layanan: 'EZ', nama: 'J&T EZ', biaya: beratKg * MOCK_JNT_PER_KG, estimasi: '3–4 hari' }];
}
async function providerTarif(config, { asal, tujuan, beratGram, kurir }) {
  const body = new URLSearchParams({ origin: asal, destination: tujuan, weight: String(beratGram), courier: kurir, price: 'lowest' });
  const response = await fetchProvider(config, new URL('calculate/domestic-cost', PROVIDER_URL), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body, message: TARIF_ERROR });
  if (!response.ok) throw providerError(response.status, TARIF_ERROR);
  try {
    const payload = await response.json();
    if (!Array.isArray(payload.data) || !payload.data.every((rate) => typeof rate.code === 'string' && typeof rate.name === 'string' && typeof rate.service === 'string' && typeof rate.etd === 'string' && Number.isSafeInteger(rate.cost) && rate.cost >= 0)) throw new Error();
    return payload.data.map((rate) => ({ kurir: rate.code, layanan: rate.service, nama: `${rate.name} ${rate.service}`, biaya: rate.cost, estimasi: rate.etd }));
  } catch { throw providerError(response.status, TARIF_ERROR); }
}
const TRACKING_ERROR = 'Resi tidak ditemukan di sistem kurir. Cek lagi nomornya atau coba beberapa jam lagi.';
export function normalizeStatus(value, delivered) {
  const status = String(value ?? '').toUpperCase();
  if (delivered || status === 'DELIVERED') return 'terkirim';
  if (/FAIL|RETURN|CANCEL/.test(status)) return 'gagal';
  if (/TRANSIT|ON PROCESS|ON DELIVERY|IN DELIVERY/.test(status)) return 'dalam_perjalanan';
  if (/PICKUP|RECEIVED|PROCESS/.test(status)) return 'diproses';
  return 'tidak_dikenal';
}
async function providerTracking(config, { kurir, resi }) {
  const url = new URL('track/waybill', PROVIDER_URL);
  url.searchParams.set('awb', resi);
  url.searchParams.set('courier', kurir);
  const response = await fetchProvider(config, url, { method: 'POST', message: TRACKING_ERROR });
  if (!response.ok) throw providerError(response.status, TRACKING_ERROR);
  try {
    const payload = await response.json();
    if (!payload.data || !Array.isArray(payload.data.manifest)) throw new Error();
    const status = normalizeStatus(payload.data.delivery_status?.status ?? payload.data.summary?.status, payload.data.delivered === true);
    const riwayat = payload.data.manifest.map((entry) => ({ waktu: `${entry.manifest_date}T${entry.manifest_time}+07:00`, lokasi: entry.city_name ?? '', ket: entry.manifest_description ?? '' }));
    return { kurir, resi, status, terkirim: status === 'terkirim', riwayat };
  } catch { throw providerError(response.status, TRACKING_ERROR); }
}
function mockTracking({ kurir, resi }, scenario) {
  checkMockScenario(scenario, TRACKING_ERROR);
  if (scenario === 'resi-salah') throw providerError(404, TRACKING_ERROR);
  return { kurir, resi, status: 'dalam_perjalanan', terkirim: false, riwayat: [{ waktu: '2026-12-18T09:00:00+07:00', lokasi: 'Semarang', ket: 'Dalam perjalanan' }] };
}
export function createOngkirClient(config) {
  return {
    assertEnabled: () => assertOngkirEnabled(config),
    lacak: (input) => config.ongkirMode === 'mock' ? mockTracking(input, config.ongkirMockSkenario) : providerTracking(config, input),
    searchTujuan: (cari) => config.ongkirMode === 'mock' ? searchMockTujuan(cari, config.ongkirMockSkenario) : searchProviderTujuan(config, cari),
    getTarif: (input) => config.ongkirMode === 'mock' ? mockTarif(input, config.ongkirMockSkenario) : providerTarif(config, input),
  };
}
