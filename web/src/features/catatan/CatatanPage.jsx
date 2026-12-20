import { useState } from 'react';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { DataTable } from '../../shared/ui/DataTable.jsx';
import { Icon } from '../../shared/ui/Icon.jsx';
import { InlineError } from '../../shared/ui/InlineError.jsx';
import { Skeleton } from '../../shared/ui/Skeleton.jsx';
import { useCatatan } from './catatanApi.js';
import './catatan.css';

const WAKTU_WIB = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' });
const BAGIAN = ['Pesanan', 'Produksi', 'Isi gudang', 'Pengaturan', 'Produk', 'Pemesan', 'Resep'];

function AuditTimeline({ records }) {
  const columns = [
    { key: 'waktu', label: 'Waktu', className: 'col-nowrap' },
    { key: 'bagian', label: 'Bagian', className: 'col-nowrap' },
    { key: 'aksi', label: 'Kejadian', className: 'col-nowrap' },
    { key: 'ringkas', label: 'Rincian', className: 'col-summary' },
    { key: 'alasan', label: 'Alasan', className: 'col-summary' },
    { key: 'oleh', label: 'Oleh', className: 'col-nowrap' },
  ];
  const rows = records.map((row) => ({ ...row, waktu: `${WAKTU_WIB.format(new Date(row.waktu))} WIB`, alasan: row.alasan || '–' }));
  return <DataTable columns={columns} rows={rows} emptyState="Belum ada catatan perubahan." />;
}

function CatatanFilter({ bagian = '', selectBagian }) {
  return (
    <>
      <div className="catatan-segment" role="group" aria-label="Saring catatan">
        {['', ...BAGIAN].map((pilihan) => (
          <button className="btn sm" type="button" key={pilihan} aria-pressed={bagian === pilihan} onClick={() => selectBagian(pilihan)}>
            {pilihan || 'Semua'}
          </button>
        ))}
      </div>
      <label className="catatan-select">
        Saring catatan
        <select className="input" value={bagian} onChange={(event) => selectBagian(event.target.value)}>
          <option value="">Semua bagian</option>
          {BAGIAN.map((pilihan) => <option key={pilihan} value={pilihan}>{pilihan}</option>)}
        </select>
      </label>
    </>
  );
}

export function CatatanPage() {
  const [filter, setFilter] = useState({ page: 1 });
  const catatan = useCatatan(filter);
  return (
    <>
      <PageHeader eyebrow="Catatan perubahan" title="Semua perubahan tercatat, tidak ada yang dihapus">
        <p className="lead">Pesanan, produksi, dan isi gudang tidak bisa dihapus atau ditimpa diam-diam. Salah catat diperbaiki lewat Koreksi atau Batalkan dengan alasan, dan angka lamanya tetap terlihat di sini.</p>
      </PageHeader>
      <section className="card catatan-card">
        <div className="card-h">
          <div>
            <h2>{catatan.data?.meta.total ?? '–'} catatan</h2>
            <p className="muted small">Pemilik bisa membuka halaman ini kapan saja</p>
          </div>
          <CatatanFilter bagian={filter.bagian} selectBagian={(bagian) => setFilter({ page: 1, bagian: bagian || undefined })} />
        </div>
        {catatan.isPending && <Skeleton />}
        {catatan.isError && <InlineError message="Catatan belum bisa dimuat." onRetry={catatan.refetch} />}
        {catatan.data && (
          <>
            <AuditTimeline records={catatan.data.data} />
            <div className="row catatan-pagination">
              <button className="button" type="button" disabled={filter.page <= 1} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}>Sebelumnya</button>
              <button className="button" type="button" disabled={filter.page * catatan.data.meta.limit >= catatan.data.meta.total} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>Berikutnya</button>
            </div>
          </>
        )}
      </section>
      <div className="callout info catatan-callout">
        <Icon name="lock" />
        <p className="small">Tabel catatan hanya bisa ditambah, dan setiap baris menyimpan nilai sebelum dan sesudah.</p>
      </div>
    </>
  );
}
