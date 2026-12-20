import { formatInputAngka, formatTanggalSingkat } from '../../shared/format.js';
import { PRODUKSI_COPY } from './produksi.copy.js';

const DAYS_PER_WEEK = 7;
const DAY_DIGITS = 2;
const SUNDAY_INDEX = 0;
export const YEAR_MONTH_LENGTH = 7;

export function includesProductionDate(produksi, tanggal) {
  return produksi.status !== 'batal' && produksi.mulai <= tanggal && (produksi.selesai ?? produksi.mulai) >= tanggal;
}

export function shiftMonth(bulan, offset) {
  const [tahun, nomorBulan] = bulan.split('-').map(Number);
  return new Date(Date.UTC(tahun, nomorBulan - 1 + offset, 1)).toISOString().slice(0, YEAR_MONTH_LENGTH);
}

export function buildCalendarDays(bulan) {
  const [tahun, nomorBulan] = bulan.split('-').map(Number);
  const jumlahHari = new Date(Date.UTC(tahun, nomorBulan, 0)).getUTCDate();
  const hariPertama = (new Date(Date.UTC(tahun, nomorBulan - 1, 1)).getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  const labelBulan = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${bulan}-01T00:00:00Z`));
  const slots = Array.from({ length: hariPertama + jumlahHari }, (_unused, index) => {
    const nomorHari = index - hariPertama + 1;
    if (nomorHari < 1) return { key: `kosong-${index}`, isKosong: true };
    const tanggal = `${bulan}-${String(nomorHari).padStart(DAY_DIGITS, '0')}`;
    const hariMinggu = new Date(`${tanggal}T00:00:00Z`).getUTCDay();
    return { key: tanggal, isKosong: false, nomorHari, tanggal, hariMinggu };
  });
  return { labelBulan, slots };
}

export function isTanggalNonKerja(kalender, tanggal, hariMinggu) {
  if (kalender?.libur?.includes(tanggal)) return true;
  if (Array.isArray(kalender?.hariKerja)) return !kalender.hariKerja.includes(hariMinggu);
  return hariMinggu === SUNDAY_INDEX;
}

export function formatNilaiUnit(nilai, unit) {
  if (nilai == null) return '–';
  const unitBersih = unit?.trim();
  return unitBersih ? `${formatInputAngka(nilai)} ${unitBersih}` : formatInputAngka(nilai);
}

export function formatRincianBaris(baris) {
  return baris.map((row) => `${row.nama}: ${formatNilaiUnit(row.rencana, row.unit)}`).join(' · ');
}

export function summarizeKuantitasProduksi(baris, field) {
  const barisTerisi = baris.filter((row) => row[field] != null);
  if (!barisTerisi.length) return ['–'];
  const totalPerUnit = new Map();
  const barisTanpaUnit = [];
  for (const row of barisTerisi) {
    const unitBersih = row.unit?.trim();
    if (unitBersih) {
      totalPerUnit.set(unitBersih, (totalPerUnit.get(unitBersih) ?? 0) + Number(row[field]));
    } else {
      barisTanpaUnit.push(formatInputAngka(row[field]));
    }
  }
  const ringkasanUnit = [...totalPerUnit.entries()]
    .map(([namaUnit, jumlah]) => `${formatInputAngka(jumlah)} ${namaUnit}`);
  return [...ringkasanUnit, ...barisTanpaUnit];
}

export function formatRentangTanggalProduksi(mulai, selesai) {
  const labelMulai = formatTanggalSingkat(mulai);
  if (!selesai) return `${labelMulai} · ${PRODUKSI_COPY.missingSelesai}`;
  if (selesai === mulai) return labelMulai;
  return `${labelMulai} – ${formatTanggalSingkat(selesai)}`;
}

export function formatKonteksProduksi(produksi) {
  return `${produksi.kode} · ${formatRentangTanggalProduksi(produksi.mulai, produksi.selesai)}`;
}
