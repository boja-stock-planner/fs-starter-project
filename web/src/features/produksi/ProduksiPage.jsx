import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '../../shared/ui/DataTable.jsx';
import { Drawer } from '../../shared/ui/Drawer.jsx';
import { Icon } from '../../shared/ui/Icon.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { formatTanggalSingkat } from '../../shared/format.js';
import { ProductionActions } from './ProductionActions.jsx';
import { ProductionCalendar, ProductionDayDetail } from './ProductionCalendar.jsx';
import { ProductionEdit } from './ProductionEdit.jsx';
import { PRODUCTION_CHIP_CLASSES, PRODUCTION_LABELS, PRODUKSI_COPY } from './produksi.copy.js';
import {
  YEAR_MONTH_LENGTH,
  formatKonteksProduksi,
  formatRentangTanggalProduksi,
  formatRincianBaris,
  summarizeKuantitasProduksi,
} from './produksiFormat.js';
import { useKalenderProduksi, useProduksi, useTanggalProduksi } from './produksiApi.js';
import './produksi.css';

const RINGKAS_PRODUK_COUNT = 2;

function countProduksiAktif(daftarProduksi) {
  if (!daftarProduksi) return null;
  return daftarProduksi.filter((row) => row.status === 'direncanakan' || row.status === 'dibuat').length;
}

function ProductionQuantity({ baris, field }) {
  const daftarRingkasan = summarizeKuantitasProduksi(baris, field);
  return (
    <div className="production-quantities">
      {daftarRingkasan.map((teks, index) => <span key={`${field}-${index}`}>{teks}</span>)}
    </div>
  );
}

function ProductionList({ daftarProduksi, onEdit }) {
  const columns = [
    { key: 'kode', label: 'Kode', className: 'production-code' },
    { key: 'tanggal', label: 'Tanggal', className: 'production-dates' },
    { key: 'isi', label: 'Isi', className: 'production-summary' },
    { key: 'rencana', label: 'Rencana', className: 'r num' },
    { key: 'jadi', label: 'Jadi', className: 'r num' },
    { key: 'status', label: 'Keadaan', className: 'production-status' },
    { key: 'aksi', label: 'Aksi', className: 'production-actions-cell' },
  ];
  const rows = daftarProduksi.map((row) => ({
    id: row.id,
    kode: <span className={row.status === 'batal' ? 'muted' : 'production-code-text'}>{row.kode}</span>,
    tanggal: row.selesai
      ? formatRentangTanggalProduksi(row.mulai, row.selesai)
      : <>{formatTanggalSingkat(row.mulai)}<br /><span className="muted xs">{PRODUKSI_COPY.missingSelesai}</span></>,
    isi: (
      <span title={formatRincianBaris(row.baris)}>
        {row.baris.slice(0, RINGKAS_PRODUK_COUNT).map((baris) => baris.nama).join(', ')}
        {row.baris.length > RINGKAS_PRODUK_COUNT && (
          <span className="chip st-belum">+{row.baris.length - RINGKAS_PRODUK_COUNT} lainnya</span>
        )}
      </span>
    ),
    rencana: <ProductionQuantity baris={row.baris} field="rencana" />,
    jadi: <ProductionQuantity baris={row.baris} field="jadi" />,
    status: <span className={PRODUCTION_CHIP_CLASSES[row.status]}>{PRODUCTION_LABELS[row.status]}</span>,
    aksi: <ProductionActions produksi={row} onEdit={onEdit} />,
  }));
  return (
    <section className="card production-list">
      <div className="card-h">
        <div><h2>{PRODUKSI_COPY.listTitle}</h2><p className="muted small">{PRODUKSI_COPY.listSubtitle}</p></div>
      </div>
      <DataTable columns={columns} rows={rows} emptyState={PRODUKSI_COPY.emptyList} />
    </section>
  );
}

function ProductionLead({ jumlahAktif }) {
  return (
    <p className="lead production-lead">
      {jumlahAktif == null
        ? 'Memuat jadwal produksi… '
        : <><b>{jumlahAktif} produksi berjalan atau direncanakan.</b>{' '}</>}
      Saat ditandai selesai, isi gudang bertambah sendiri.
    </p>
  );
}

function ProductionMonth({ tanggal }) {
  const [bulan, setBulan] = useState(tanggal.slice(0, YEAR_MONTH_LENGTH));
  const [editing, setEditing] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const produksi = useProduksi(bulan);
  const kalender = useKalenderProduksi(bulan);

  return (
    <>
      <PageHeader eyebrow={PRODUKSI_COPY.eyebrow} title={PRODUKSI_COPY.title}>
        <ProductionLead jumlahAktif={countProduksiAktif(produksi.data)} />
        <div className="row">
          <Link className="btn on-band" to="/hitung"><Icon name="plus" />Rencana baru</Link>
        </div>
      </PageHeader>
      {produksi.isPending && <p>Memuat…</p>}
      {produksi.isError && <p role="alert">Periksa isian.</p>}
      {kalender.isError && (
        <p className="callout err small" role="alert">
          Kegiatan kalender belum bisa dimuat. <button type="button" className="btn sm" onClick={() => kalender.refetch()}>Coba lagi</button>
        </p>
      )}
      {produksi.data && (
        <>
          <ProductionCalendar bulan={bulan} daftarProduksi={produksi.data} kalender={kalender.data} tanggalHariIni={tanggal} onSelectDate={setSelectedDate} onChangeMonth={setBulan} />
          <ProductionList daftarProduksi={produksi.data} onEdit={setEditing} />
        </>
      )}
      <ProductionDayDetail tanggal={selectedDate} kalender={kalender.data} daftarProduksi={produksi.data ?? []} onClose={() => setSelectedDate('')} onEdit={setEditing} />
      {editing && (
        <Drawer open title="Ubah rencana produksi" description={formatKonteksProduksi(editing)} onClose={() => setEditing(null)}>
          <ProductionEdit produksi={editing} onClose={() => setEditing(null)} />
        </Drawer>
      )}
    </>
  );
}

export function ProduksiPage() {
  const tanggal = useTanggalProduksi();
  return (
    <>
      {tanggal.isPending && <p>Memuat…</p>}
      {tanggal.isError && <p role="alert">Periksa isian.</p>}
      {tanggal.data && <ProductionMonth tanggal={tanggal.data.data.tanggal} />}
    </>
  );
}
