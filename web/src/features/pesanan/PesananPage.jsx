import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { Drawer } from '../../shared/ui/Drawer.jsx';
import { Icon } from '../../shared/ui/Icon.jsx';
import { toast } from '../../shared/ui/Toaster.jsx';
import { formatRupiah, formatTanggalSingkat } from '../../shared/format.js';
import { BAYAR_LABELS, KIRIM_LABELS, URUT_LABELS } from './pesanan.copy.js';
import { OrderList } from './OrderList.jsx';
import { OrderForm } from './OrderForm.jsx';
import { InvoiceView } from './InvoiceView.jsx';
import { OrderActions } from './OrderActions.jsx';
import { OrderFulfillment } from './OrderFulfillment.jsx';
import { useDetailPesanan, usePesanan, usePilihanPesanan, useExportPesanan, useRingkasanPesanan } from './pesananApi.js';
import './pesanan.css';

function OrderDetail({ id, initialAction }) {
  const detail = useDetailPesanan(id);
  if (detail.isPending) return <p role="status">Memuat…</p>;
  if (detail.isError) return <div role="alert"><p>Nota gagal dimuat.</p><button className="btn sm" onClick={() => detail.refetch()}>Coba lagi</button></div>;
  const pesanan = detail.data;
  return <>
    <InvoiceView pesanan={pesanan} />
    <p className="muted small">{KIRIM_LABELS[pesanan.statusKirim]} · {BAYAR_LABELS[pesanan.statusBayar]}</p>
    <div className="drawer-actions"><button className="btn primary" onClick={() => window.print()}><Icon name="copy" />Cetak / simpan PDF</button></div>
    <OrderActions pesanan={pesanan} />
    <OrderFulfillment pesanan={pesanan} initialAction={initialAction} />
  </>;
}
function FilterStatusFields({ filter, onChange }) {
  return <>
    <label>Kirim<select className="input" value={filter.kirim ?? ''} onChange={(event) => onChange('kirim', event.target.value)}><option value="">Semua</option><option value="baru">Belum dikirim</option><option value="dikirim">Dikirim</option><option value="batal">Batal</option></select></label>
    <label>Bayar<select className="input" value={filter.bayar ?? ''} onChange={(event) => onChange('bayar', event.target.value)}><option value="">Semua</option><option value="belum-lunas">Belum lunas</option><option value="belum">Belum bayar</option><option value="sebagian">Sebagian</option><option value="lunas">Lunas</option></select></label>
  </>;
}
function FilterDateFields({ filter, onChange }) {
  return <>
    <label>Dari<input className="input" type="date" value={filter.dari ?? ''} onChange={(event) => onChange('dari', event.target.value)} /></label>
    <label>Sampai<input className="input" type="date" value={filter.sampai ?? ''} onChange={(event) => onChange('sampai', event.target.value)} /></label>
    <label>Urutkan<select className="input" value={filter.urut ?? 'baru'} onChange={(event) => onChange('urut', event.target.value === 'baru' ? '' : event.target.value)}><option value="baru">Terbaru dulu</option><option value="lama">Terlama dulu</option><option value="nilai">Nilai terbesar</option></select></label>
  </>;
}
function FilterDrawer({ filter, setFilter, onClose }) {
  const pilihan = usePilihanPesanan();
  function updateField(key, value) {
    setFilter({ ...filter, [key]: value || undefined, page: 1 });
  }
  return <div className="drawer-form">
    {pilihan.isPending && <p role="status">Memuat pemesan…</p>}
    {pilihan.isError && <div role="alert"><p>Daftar pemesan gagal dimuat.</p><button className="btn sm" onClick={() => pilihan.refetch()}>Coba lagi</button></div>}
    <label>Pemesan<select className="input" value={filter.pemesanId ?? ''} onChange={(event) => updateField('pemesanId', event.target.value)}><option value="">Semua pemesan</option>{pilihan.data?.pemesan.map((row) => <option key={row.id} value={row.id}>{row.nama}</option>)}</select></label>
    <FilterStatusFields filter={filter} onChange={updateField} />
    <FilterDateFields filter={filter} onChange={updateField} />
    <div className="drawer-actions">
      <button className="btn ghost" type="button" onClick={() => setFilter({ page: 1 })}>Atur ulang</button>
      <button className="btn primary" type="button" onClick={onClose}><Icon name="check" />Terapkan</button>
    </div>
  </div>;
}
function getActiveFilters(filter) {
  return Object.entries(filter).filter(([key, value]) => key !== 'page' && value && !(key === 'urut' && value === 'baru'));
}
function formatChipLabel(key, value, pemesanList) {
  const formatters = {
    kirim: () => KIRIM_LABELS[value] ?? value,
    bayar: () => BAYAR_LABELS[value] ?? value,
    urut: () => URUT_LABELS[value] ?? value,
    dari: () => `Dari: ${formatTanggalSingkat(value)}`,
    sampai: () => `Sampai: ${formatTanggalSingkat(value)}`,
    pemesanId: () => pemesanList.find((row) => row.id === value)?.nama ?? 'Pemesan terpilih',
  };
  return formatters[key] ? formatters[key]() : `${key}: ${value}`;
}
function ActiveFilterChips({ activeFilters, filter, setFilter, pemesanList }) {
  if (!activeFilters.length) return null;
  return <div className="order-filter-chips">
    {activeFilters.map(([key, value]) => <button className="order-filter-chip" type="button" key={key} aria-label={`Hapus saringan ${key}`} onClick={() => setFilter({ ...filter, [key]: undefined, page: 1 })}>{formatChipLabel(key, value, pemesanList)}<Icon name="x" /></button>)}
    <button className="order-filter-chip order-filter-reset" type="button" onClick={() => setFilter({ page: 1 })}>Hapus semua</button>
  </div>;
}
function initialDrawer(searchParams) {
  if (searchParams.get('baru') === '1') return 'baru';
  if (searchParams.has('nota')) return 'detail';
  return '';
}
function drawerTitle(drawer) {
  if (drawer === 'baru') return 'Catat pesanan';
  if (drawer === 'filter') return 'Saring nota';
  return 'Nota';
}
function drawerDescription(drawer, selectedOrder) {
  if (drawer === 'baru') return 'Pesanan baru';
  if (drawer === 'filter') return 'Saring daftar nota';
  if (selectedOrder) return `Nota No. ${selectedOrder.no} · ${selectedOrder.pemesan.nama}`;
  return 'Detail nota';
}
function OrderSummary({ setFilter }) {
  const ringkasan = useRingkasanPesanan();
  if (ringkasan.isPending) return <p role="status">Memuat ringkasan nota…</p>;
  if (ringkasan.isError) return <div className="card"><p role="alert">Ringkasan nota gagal dimuat.</p><button className="btn sm" onClick={() => ringkasan.refetch()}>Coba lagi</button></div>;
  const { belumDikirim, belumLunas, bulanIni } = ringkasan.data;
  const awalBulan = `${bulanIni.bulan}-01`;
  const [tahun, bulan] = bulanIni.bulan.split('-').map(Number);
  const akhirBulan = new Date(Date.UTC(tahun, bulan, 0)).toISOString().slice(0, 'YYYY-MM-DD'.length);
  return <div className="kpis order-summary">
    <button className="kpi" onClick={() => setFilter({ kirim: 'baru', page: 1 })}><p className="eyebrow">Belum dikirim</p><b className={`num ${belumDikirim.jumlahNota > 0 ? 'order-kpi-amber' : ''}`}>{belumDikirim.jumlahNota} nota</b><p className="xs muted">Lihat yang perlu dikirim</p></button>
    <button className="kpi" onClick={() => setFilter({ bayar: 'belum-lunas', page: 1 })}><p className="eyebrow">Belum lunas</p><b className={`num ${belumLunas.jumlahNota > 0 ? 'order-kpi-red' : ''}`}>{formatRupiah(belumLunas.nominal)}</b><p className="xs muted">sisa tagihan dari {belumLunas.jumlahNota} nota</p></button>
    <button className="kpi" onClick={() => setFilter({ dari: awalBulan, sampai: akhirBulan, page: 1 })}><p className="eyebrow">Bulan ini · {bulanIni.bulan}</p><b className="num">{bulanIni.jumlahNota} nota</b><p className="xs muted">{formatRupiah(bulanIni.nominal)}</p></button>
  </div>;
}
function SavedNotice({ saved }) {
  if (!saved) return null;
  return <div className="callout gold" role="status">
    <div><p>Nota No. {saved.no} tersimpan.</p>{saved.cekStok.filter((row) => !row.cukup).map((row) => <p key={row.produkId}>{row.produkId}: {row.isi == null ? 'Isi gudang belum dihitung.' : `Isi gudang kurang ${row.kurang}.`}</p>)}</div>
  </div>;
}
function PesananDrawer({ drawer, selectedOrder, onClose, content }) {
  return <Drawer open={Boolean(drawer)} title={drawerTitle(drawer)} description={drawerDescription(drawer, selectedOrder)} onClose={onClose}>{content}</Drawer>;
}
function renderDrawerContent({ drawer, id, initialAction, filter, setFilter, onSaved, onClose }) {
  if (drawer === 'baru') return <OrderForm onSaved={onSaved} />;
  if (drawer === 'filter') return <FilterDrawer filter={filter} setFilter={setFilter} onClose={onClose} />;
  if (drawer === 'detail') return <OrderDetail key={`${id}-${initialAction}`} id={id} initialAction={initialAction} />;
  return null;
}
function triggerExcelDownload(file) {
  const alamat = URL.createObjectURL(file);
  const tautan = document.createElement('a');
  tautan.href = alamat;
  tautan.download = 'pesanan.xlsx';
  tautan.click();
  URL.revokeObjectURL(alamat);
  toast.success('Excel diunduh.');
}
export function PesananPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState(() => ({ page: 1, kirim: searchParams.get('kirim') || undefined }));
  const [drawer, setDrawer] = useState(() => initialDrawer(searchParams));
  const [id, setId] = useState(() => searchParams.get('nota') ?? '');
  const [initialAction, setInitialAction] = useState('');
  const [saved, setSaved] = useState(null);
  const daftar = usePesanan(filter);
  const pilihan = usePilihanPesanan({ enabled: Boolean(filter.pemesanId) });
  const ekspor = useExportPesanan();
  const activeFilters = getActiveFilters(filter);
  const selectedOrder = daftar.data?.data.find((row) => row.id === id);
  function closeDrawer() {
    setDrawer('');
    if (!searchParams.has('baru') && !searchParams.has('nota')) return;
    const remaining = new URLSearchParams(searchParams);
    remaining.delete('baru');
    remaining.delete('nota');
    setSearchParams(remaining, { replace: true });
  }
  function openDetail(pesananId, aksi = '') {
    setInitialAction(aksi);
    setId(pesananId);
    setDrawer('detail');
  }
  function handleSaved(pesanan) {
    setSaved(pesanan);
    closeDrawer();
    toast.success('Pesanan tersimpan.');
  }
  return <>
    <PageHeader eyebrow="Pesanan" title="Pesanan dari WA dicatat di sini">
      <div className="row order-header-actions">
        <button className="btn on-band" onClick={() => setDrawer('baru')}><Icon name="plus" />Catat pesanan</button>
        <button className="btn on-band-ghost" disabled={ekspor.isPending} onClick={() => ekspor.mutate(filter, { onSuccess: triggerExcelDownload })}><Icon name="download" />Unduh Excel</button>
      </div>
    </PageHeader>
    <OrderSummary setFilter={setFilter} />
    {ekspor.isError && <p role="alert">Gagal mengunduh Excel.</p>}
    <SavedNotice saved={saved} />
    <section className="card order-list">
      <div className="card-h">
        <div><h2>Daftar nota</h2></div>
        <button className="btn" onClick={() => setDrawer('filter')}><Icon name="filter" />Saring{activeFilters.length > 0 && <span className="order-filter-badge">{activeFilters.length}</span>}</button>
      </div>
      <ActiveFilterChips activeFilters={activeFilters} filter={filter} setFilter={setFilter} pemesanList={pilihan.data?.pemesan ?? []} />
      <OrderList daftar={daftar} filter={filter} setFilter={setFilter} showDetail={(pesananId) => openDetail(pesananId)} showAction={(pesananId, aksi) => openDetail(pesananId, aksi)} />
      <p className="xs muted order-rule-note">Nota tidak bisa dihapus, hanya dikoreksi atau dibatalkan dengan alasan.</p>
    </section>
    <PesananDrawer drawer={drawer} selectedOrder={selectedOrder} onClose={closeDrawer} content={renderDrawerContent({ drawer, id, initialAction, filter, setFilter, onSaved: handleSaved, onClose: closeDrawer })} />
  </>;
}
