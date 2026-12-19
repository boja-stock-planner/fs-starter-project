const LABELS = {
  gramPerSachet: 'Berat sachet', kemasPerHari: 'Kemas per hari', masaSimpan: 'Masa simpan', jarakProduksi: 'Jarak produksi',
  hariBikin: 'Hari produksi', gilingKgPerHari: 'Giling per hari', susutGiling: 'Susut giling', cadangan: 'Cadangan',
  kirimHari: 'Hari pengiriman', hariKerja: 'Hari kerja', libur: 'Hari libur', nama: 'Nama', harga: 'Harga', aktif: 'Aktif', status: 'Status', statusKirim: 'Status kirim', bahan: 'Bahan resep',
};
function formatNilai(nilai) {
  if (nilai == null) return '–';
  if (typeof nilai === 'number') return new Intl.NumberFormat('id-ID').format(nilai);
  if (typeof nilai === 'boolean') return nilai ? 'Ya' : 'Tidak';
  if (Array.isArray(nilai)) return nilai.every((entry) => typeof entry !== 'object') ? nilai.join(', ') : 'diubah';
  if (typeof nilai === 'object') return 'diubah';
  return String(nilai);
}
function formatPerubahanBaris(id, lama, baru) {
  const barisLama = lama.get(id) ?? { qty: 0 };
  const barisBaru = baru.get(id) ?? { qty: 0 };
  return `${barisBaru.nama ?? barisLama.nama ?? id} ${formatNilai(barisLama.qty)} → ${formatNilai(barisBaru.qty)}`;
}
function formatBaris(sebelum, sesudah) {
  const lama = new Map((sebelum.baris ?? []).map((row) => [row.produkId, row]));
  const baru = new Map((sesudah.baris ?? []).map((row) => [row.produkId, row]));
  const ids = new Set([...lama.keys(), ...baru.keys()]);
  return [...ids].filter((id) => Number(lama.get(id)?.qty ?? 0) !== Number(baru.get(id)?.qty ?? 0)).map((id) => formatPerubahanBaris(id, lama, baru));
}
function formatChange(key, sebelum, sesudah) {
  const label = LABELS[key] ?? key;
  const lama = formatNilai(sebelum);
  const baru = formatNilai(sesudah);
  if (lama === 'diubah' && baru === 'diubah') return `${label} diubah`;
  return `${label}: ${lama} → ${baru}`;
}
function formatChanges(sebelum, sesudah) {
  return Object.keys(sesudah).filter((key) => key !== 'baris' && JSON.stringify(sebelum[key]) !== JSON.stringify(sesudah[key])).map((key) => formatChange(key, sebelum[key], sesudah[key]));
}
export function formatRingkas(record) {
  const sebelum = record.sebelum ?? {};
  const sesudah = record.sesudah ?? {};
  const changes = [...formatBaris(sebelum, sesudah), ...formatChanges(sebelum, sesudah)];
  const nomor = sesudah.no ?? sebelum.no;
  const kode = sesudah.kode ?? sebelum.kode;
  const awalan = nomor ? `No. ${nomor}` : kode;
  return [awalan, ...changes].filter(Boolean).join(' · ') || record.aksi;
}
