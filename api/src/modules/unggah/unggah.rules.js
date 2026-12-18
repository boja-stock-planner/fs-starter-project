import { InvalidUnggahanError } from './unggah.errors.js';
import { findHeader, mapRow } from './unggah.rows.js';

const MAX_HARGA_RUPIAH = 2_147_483_647;
const invalidFile = (message, detail) => new InvalidUnggahanError(message, detail);

function hasValidValues(row) {
  return Boolean(
    row.no &&
    row.tanggal &&
    Number.isFinite(row.qty) &&
    row.qty > 0 &&
    Number.isInteger(row.harga) &&
    row.harga >= 0 &&
    row.harga <= MAX_HARGA_RUPIAH &&
    row.nilai === row.qty * row.harga,
  );
}
function indexBy(entries, key) {
  const index = new Map();
  for (const entry of entries) {
    const matches = index.get(entry[key]) || [];
    matches.push(entry);
    index.set(entry[key], matches);
  }
  return index;
}
function indexMaster(pemesans, produks) {
  return {
    pemesanKode: indexBy(pemesans, 'kode'),
    pemesanNama: indexBy(pemesans, 'nama'),
    produkId: indexBy(produks, 'id'),
    produkNama: indexBy(produks, 'nama'),
  };
}
function findPemesanError(matches) {
  if (!matches.length) return 'Pemesan tidak dikenal.';
  if (matches.length > 1) return 'Nama pemesan tidak unik.';
  return null;
}
function findMasterMatches(row, master) {
  const pemesanIndex = row.isClean ? master.pemesanKode : master.pemesanNama;
  const produkIndex = row.isClean ? master.produkId : master.produkNama;
  return {
    pemesans: pemesanIndex.get(row.pemesan) || [],
    produks: produkIndex.get(row.produk) || [],
  };
}
function findRowError(row, master) {
  if (!row.tanggal) return 'Tanggal tidak valid.';
  if (!hasValidValues(row)) return 'Periksa isian.';
  const { pemesans: matchesPemesan, produks: matchesProduk } = findMasterMatches(row, master);
  const pemesanError = findPemesanError(matchesPemesan);
  if (pemesanError) return pemesanError;
  if (!matchesProduk.length) return 'Produk tidak dikenal.';
  if (matchesProduk.length > 1) return 'Nama produk tidak unik.';
  const pemesan = matchesPemesan[0];
  const produk = matchesProduk[0];
  if (row.unit !== (produk.jenis === 'sachet' ? 'pcs' : 'kg')) return 'Unit tidak sesuai.';
  row.pemesanId = pemesan.id;
  row.produkId = produk.id;
  return null;
}
function conflictsWithPesanan(row, seen) {
  const pesanan = seen.get(row.no);
  if (!pesanan) {
    seen.set(row.no, {
      pemesanId: row.pemesanId,
      tanggal: row.tanggal,
      produkIds: new Set([row.produkId]),
    });
    return false;
  }
  if (
    pesanan.pemesanId !== row.pemesanId ||
    pesanan.tanggal !== row.tanggal ||
    pesanan.produkIds.has(row.produkId)
  )
    return true;
  pesanan.produkIds.add(row.produkId);
  return false;
}
function recordUnknown(summary, row, baris) {
  let produk = summary.unknownIndex.get(row.produk);
  if (!produk) {
    produk = { teks: row.produk, baris: [], saran: null };
    summary.produkTakDikenal.push(produk);
    summary.unknownIndex.set(row.produk, produk);
  }
  produk.baris.push(baris);
}
function appendRow(summary, { row, baris }, master) {
  const pesan = findRowError(row, master);
  if (pesan) {
    summary.galat.push({ baris, pesan });
    if (pesan === 'Produk tidak dikenal.') recordUnknown(summary, row, baris);
    return;
  }
  if (conflictsWithPesanan(row, summary.seen)) {
    summary.galat.push({ baris, pesan: 'Produk duplikat dalam nota.' });
    return;
  }
  summary.valid.push(row);
}
export function validateRows({ rows, lineNumbers }, pemesans, produks) {
  const header = findHeader(rows);
  const master = indexMaster(pemesans, produks);
  const summary = {
    valid: [],
    galat: [],
    produkTakDikenal: [],
    seen: new Map(),
    unknownIndex: new Map(),
  };
  for (let index = header.index + 1; index < rows.length; index += 1) {
    if (
      rows[index].every((cell) => cell === null || cell === undefined || String(cell).trim() === '')
    )
      continue;
    const row = mapRow(rows[index], header);
    const baris = lineNumbers?.[index] ?? index + 1;
    row.baris = baris;
    appendRow(summary, { row, baris }, master);
  }
  if (!summary.valid.length)
    throw invalidFile(`File belum bisa dipakai. ${summary.galat[0]?.pesan || 'Periksa isian.'}`, {
      galat: summary.galat,
    });
  return { valid: summary.valid, galat: summary.galat, produkTakDikenal: summary.produkTakDikenal };
}
