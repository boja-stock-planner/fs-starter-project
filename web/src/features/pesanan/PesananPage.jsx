import { useState } from 'react';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { Drawer } from '../../shared/ui/Drawer.jsx';
import { DataTable } from '../../shared/ui/DataTable.jsx';
import { Badge } from '../../shared/ui/badge.jsx';
import { toast } from '../../shared/ui/Toaster.jsx';
import { BAYAR_LABELS, KIRIM_LABELS } from './pesanan.copy.js';
import { OrderForm } from './OrderForm.jsx';
import { InvoiceView } from './InvoiceView.jsx';
import './pesanan.css';
import { OrderActions } from './OrderActions.jsx';
import { OrderFulfillment } from './OrderFulfillment.jsx';
import { useDetailPesanan, usePesanan, usePilihanPesanan, useExportPesanan } from './pesananApi.js';

const rupiah = (jumlah) => `Rp ${new Intl.NumberFormat('id-ID').format(jumlah)}`;
function OrderDetail({ id }) {
  const detail = useDetailPesanan(id);
  if (detail.isPending) return <p>Memuat…</p>;
  if (detail.isError) return <p role="alert">Nota tidak ditemukan.</p>;
  const pesanan = detail.data;
  return <><InvoiceView pesanan={pesanan} /><p>{KIRIM_LABELS[pesanan.statusKirim]} · {BAYAR_LABELS[pesanan.statusBayar]}</p><button className="button" onClick={() => window.print()}>Cetak / simpan PDF</button><OrderActions pesanan={pesanan} /><OrderFulfillment pesanan={pesanan} /></>;

}
function FilterDrawer({ filter, setFilter }) {
  const pilihan = usePilihanPesanan();
  return <div className="stack">
    <label>Pemesan<select className="input" value={filter.pemesanId ?? ''} onChange={(event) => setFilter({ ...filter, pemesanId: event.target.value || undefined, page: 1 })}><option value="">Semua pemesan</option>{pilihan.data?.pemesan.map((row) => <option key={row.id} value={row.id}>{row.nama}</option>)}</select></label>
    <label>Kirim<select className="input" value={filter.kirim ?? ''} onChange={(event) => setFilter({ ...filter, kirim: event.target.value || undefined, page: 1 })}><option value="">Semua</option><option value="baru">Belum dikirim</option><option value="dikirim">Dikirim</option><option value="batal">Batal</option></select></label>
    <label>Bayar<select className="input" value={filter.bayar ?? ''} onChange={(event) => setFilter({ ...filter, bayar: event.target.value || undefined, page: 1 })}><option value="">Semua</option><option value="belum">Belum bayar</option><option value="sebagian">Sebagian</option><option value="lunas">Lunas</option></select></label>
    <label>Dari<input className="input" type="date" value={filter.dari ?? ''} onChange={(event) => setFilter({ ...filter, dari: event.target.value || undefined, page: 1 })} /></label>
    <label>Sampai<input className="input" type="date" value={filter.sampai ?? ''} onChange={(event) => setFilter({ ...filter, sampai: event.target.value || undefined, page: 1 })} /></label>
    <label>Urutkan<select className="input" value={filter.urut ?? 'baru'} onChange={(event) => setFilter({ ...filter, urut: event.target.value })}><option value="baru">Terbaru dulu</option><option value="lama">Terlama dulu</option><option value="nilai">Nilai terbesar</option></select></label>
  </div>;
}
function drawerTitle(drawer) {
  if (drawer === 'baru') return 'Catat pesanan';
  if (drawer === 'filter') return 'Saring nota';
  return 'Nota';
}
function OrderList({ daftar, filter, setFilter, showDetail }) {
  if (daftar.isPending) return <p>Memuat…</p>;
  if (daftar.isError) return <p role="alert">Periksa isian.</p>;
  const columns = [
    { key: 'nomor', label: 'No.' }, { key: 'tanggal', label: 'Tanggal' },
    { key: 'pemesan', label: 'Pemesan' }, { key: 'ringkas', label: 'Isi' },
    { key: 'total', label: 'Nilai' }, { key: 'kirim', label: 'Kirim' },
    { key: 'bayar', label: 'Bayar' }, { key: 'aksi', label: 'Nota' },
  ];
  const rows = daftar.data.data.map((row) => ({
    id: row.id, nomor: row.no, tanggal: row.tanggal, pemesan: row.pemesan.nama,
    ringkas: row.ringkas, total: rupiah(row.total),
    kirim: <Badge>{KIRIM_LABELS[row.statusKirim]}</Badge>, bayar: <Badge>{BAYAR_LABELS[row.statusBayar]}</Badge>,
    aksi: <button className="button" onClick={() => showDetail(row.id)}>Lihat nota</button>,
  }));
  return <><p>{daftar.data.meta.total} nota</p><DataTable columns={columns} rows={rows} emptyState="Tidak ada nota untuk saringan ini." />
    <button className="button" disabled={filter.page <= 1} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}>Sebelumnya</button><button className="button" disabled={filter.page * daftar.data.meta.limit >= daftar.data.meta.total} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>Berikutnya</button></>;

}
export function PesananPage() {
  const [filter, setFilter] = useState({ page: 1 });
  const [drawer, setDrawer] = useState('');
  const [id, setId] = useState('');
  const [saved, setSaved] = useState(null);
  const daftar = usePesanan(filter);
  const ekspor = useExportPesanan();
  function download() {
    ekspor.mutate(filter, { onSuccess: (file) => {
      const alamat = URL.createObjectURL(file);
      const tautan = document.createElement('a');
      tautan.href = alamat;
      tautan.download = 'pesanan.xlsx';
      tautan.click();
      URL.revokeObjectURL(alamat);
      toast.success('Excel diunduh.');
    } });
  }
  return <>
    <PageHeader eyebrow="Pesanan" title="Pesanan dari WA dicatat di sini" />
    <div><button className="button" onClick={() => setDrawer('baru')}>Catat pesanan</button> <button className="button" disabled={ekspor.isPending} onClick={download}>Unduh Excel</button></div>
    {ekspor.isError && <p role="alert">Gagal mengunduh Excel.</p>}
    {saved && <div role="status"><p>Nota No. {saved.no} tersimpan.</p>{saved.cekStok.filter((row) => !row.cukup).map((row) => <p key={row.produkId}>{row.produkId}: {row.isi == null ? 'Isi gudang belum dihitung.' : `Isi gudang kurang ${row.kurang}.`}</p>)}</div>}
    <section className="card"><h2>Daftar nota</h2><button className="button" onClick={() => setDrawer('filter')}>Saring</button>
      <OrderList daftar={daftar} filter={filter} setFilter={setFilter} showDetail={(pesananId) => { setId(pesananId); setDrawer('detail'); }} />
      <p>Nota tidak bisa dihapus, hanya dikoreksi atau dibatalkan dengan alasan.</p></section>
    <Drawer open={Boolean(drawer)} title={drawerTitle(drawer)} onClose={() => setDrawer('')}>
      {drawer === 'baru' && <OrderForm onSaved={(pesanan) => { setSaved(pesanan); setDrawer(''); toast.success('Pesanan tersimpan.'); }} />}
      {drawer === 'filter' && <FilterDrawer filter={filter} setFilter={setFilter} />}
      {drawer === 'detail' && <OrderDetail id={id} />}
    </Drawer>
  </>;
}
