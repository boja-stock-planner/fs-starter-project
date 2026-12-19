import { useState } from 'react';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { DataTable } from '../../shared/ui/DataTable.jsx';
import { InlineError } from '../../shared/ui/InlineError.jsx';
import { Skeleton } from '../../shared/ui/Skeleton.jsx';
import { useCatatan } from './catatanApi.js';
import './catatan.css';

const WAKTU_WIB = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' });
const BAGIAN = ['Pesanan', 'Produksi', 'Isi gudang', 'Pengaturan', 'Produk', 'Pemesan', 'Resep'];
function AuditTimeline({ records }) {
  const columns = [{ key: 'waktu', label: 'Waktu' }, { key: 'bagian', label: 'Bagian' }, { key: 'aksi', label: 'Kejadian' }, { key: 'ringkas', label: 'Rincian' }, { key: 'alasan', label: 'Alasan' }, { key: 'oleh', label: 'Oleh' }];
  const rows = records.map((row) => ({ ...row, waktu: WAKTU_WIB.format(new Date(row.waktu)), alasan: row.alasan || '–' }));
  return <DataTable columns={columns} rows={rows} emptyState="Belum ada catatan perubahan." />;
}
export function CatatanPage() {
  const [filter, setFilter] = useState({ page: 1 });
  const catatan = useCatatan(filter);
  return <><PageHeader eyebrow="Catatan perubahan" title="Semua perubahan tercatat, tidak ada yang dihapus" />
    <p className="catatan-intro">Pesanan, produksi, dan isi gudang tidak bisa dihapus atau ditimpa diam-diam. Salah catat diperbaiki lewat Koreksi atau Batalkan dengan alasan, dan angka lamanya tetap terlihat di sini.</p>
    <section className="card"><h2>{catatan.data?.meta.total ?? 0} catatan</h2><p>Pemilik bisa membuka halaman ini kapan saja</p>
      <label>Saring catatan<select className="input" aria-label="Saring catatan" value={filter.bagian ?? ''} onChange={(event) => setFilter({ page: 1, bagian: event.target.value || undefined })}><option value="">Semua bagian</option>{BAGIAN.map((bagian) => <option key={bagian} value={bagian}>{bagian}</option>)}</select></label>
      {catatan.isPending && <Skeleton />}{catatan.isError && <InlineError message="Catatan belum bisa dimuat." onRetry={catatan.refetch} />}
      {catatan.data && <><AuditTimeline records={catatan.data.data} /><button className="button" disabled={filter.page <= 1} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}>Sebelumnya</button><button className="button" disabled={filter.page * catatan.data.meta.limit >= catatan.data.meta.total} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>Berikutnya</button></>}
    </section>
    <p className="card">Tabel catatan hanya bisa ditambah, dan setiap baris menyimpan nilai sebelum dan sesudah.</p>
  </>;
}
