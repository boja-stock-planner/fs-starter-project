import { DataTable } from '../../shared/ui/DataTable.jsx';
import { Badge } from '../../shared/ui/badge.jsx';
import { formatAngka, formatInputAngka, formatRupiah, formatTanggalSingkat } from '../../shared/format.js';
import { BAYAR_LABELS, KIRIM_LABELS } from './pesanan.copy.js';

const VISIBLE_PRODUK = 2;
const COLUMNS = [
  { key: 'nomor', label: 'No.', className: 'col-nowrap' },
  { key: 'tanggal', label: 'Tanggal', className: 'col-nowrap' },
  { key: 'pemesan', label: 'Pemesan', className: 'col-nowrap' },
  { key: 'ringkas', label: 'Isi', className: 'col-summary' },
  { key: 'total', label: 'Nilai', className: 'r num' },
  { key: 'kirim', label: 'Kirim', className: 'col-nowrap' },
  { key: 'bayar', label: 'Bayar', className: 'col-nowrap' },
  { key: 'aksi', label: 'Aksi', className: 'r col-nowrap' },
];

function formatUnitSummary(totalSachet, totalKg) {
  const parts = [];
  if (totalSachet > 0) parts.push(`${formatAngka(totalSachet)} sachet`);
  if (totalKg > 0) parts.push(`${formatInputAngka(totalKg)} kg`);
  return parts.join(' · ');
}
function summarizeProduk(pesanan) {
  if (!Array.isArray(pesanan.namaProduk) || !pesanan.namaProduk.length) return pesanan.ringkas;
  const jumlah = pesanan.jumlahProduk ?? pesanan.namaProduk.length;
  const visible = pesanan.namaProduk.slice(0, VISIBLE_PRODUK).join(', ');
  const remaining = Math.max(0, jumlah - VISIBLE_PRODUK);
  const unitSummary = formatUnitSummary(pesanan.totalSachet, pesanan.totalKg);
  return <>
    <span>{visible}{remaining > 0 && <span className="muted small"> · +{remaining} lainnya</span>}</span>
    {unitSummary && <p className="muted small">{unitSummary}</p>}
  </>;
}
function renderBayarCell(row) {
  if (row.statusKirim === 'batal') return <span className="muted small">–</span>;
  return <>
    <Badge className={`order-status-${row.statusBayar}`}>{BAYAR_LABELS[row.statusBayar]}</Badge>
    {row.statusBayar === 'sebagian' && row.sisa > 0 && <div className="xs muted order-sisa">sisa {formatRupiah(row.sisa)}</div>}
  </>;
}
function renderAksiCell(row, showDetail, showAction) {
  return <div className="order-row-actions">
    <button className="btn sm" onClick={() => showDetail(row.id)}>Lihat nota</button>
    {row.statusKirim === 'baru' && <button className="btn sm primary" onClick={() => showAction(row.id, 'kirim')}>Tandai dikirim</button>}
    {row.statusKirim === 'dikirim' && row.statusBayar !== 'lunas' && <button className="btn sm" onClick={() => showAction(row.id, 'pembayaran')}>Catat bayar</button>}
  </div>;
}
function Pagination({ meta, filter, setFilter, count }) {
  const awal = count ? (filter.page - 1) * meta.limit + 1 : 0;
  const akhir = count ? awal + count - 1 : 0;
  return <nav className="order-pagination" aria-label="Halaman nota">
    <p className="muted small">{awal}–{akhir} dari {meta.total} nota</p>
    <div className="order-pagination-actions">
      <button className="btn sm" disabled={filter.page <= 1} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}>Sebelumnya</button>
      <button className="btn sm" disabled={filter.page * meta.limit >= meta.total} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>Berikutnya</button>
    </div>
  </nav>;
}
export function OrderList({ daftar, filter, setFilter, showDetail, showAction }) {
  if (daftar.isPending) return <p role="status">Memuat…</p>;
  if (daftar.isError) return <div className="callout callout-danger order-list-error" role="alert"><p>Daftar nota gagal dimuat. Periksa saringan atau coba lagi.</p><button className="btn sm" onClick={() => daftar.refetch()}>Coba lagi</button></div>;
  const rows = daftar.data.data.map((row) => ({
    id: row.id,
    nomor: <span className="order-number">{row.no}{row.revisi > 0 && <small className="muted"> · koreksi {row.revisi}×</small>}</span>,
    tanggal: formatTanggalSingkat(row.tanggal),
    pemesan: <b>{row.pemesan.nama}</b>,
    ringkas: summarizeProduk(row),
    total: formatRupiah(row.total),
    kirim: <Badge className={`order-status-${row.statusKirim}`}>{KIRIM_LABELS[row.statusKirim]}</Badge>,
    bayar: renderBayarCell(row),
    aksi: renderAksiCell(row, showDetail, showAction),
  }));
  return <>
    <p className="order-total muted small">{daftar.data.meta.total} nota sesuai saringan · {formatRupiah(daftar.data.meta.jumlahNilai)}</p>
    <DataTable columns={COLUMNS} rows={rows} emptyState="Tidak ada nota untuk saringan ini." />
    <Pagination meta={daftar.data.meta} filter={filter} setFilter={setFilter} count={rows.length} />
  </>;
}
