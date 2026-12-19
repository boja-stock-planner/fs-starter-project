import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { DataTable } from '../../shared/ui/DataTable.jsx';
import { Drawer } from '../../shared/ui/Drawer.jsx';
import { ProductionEdit } from './ProductionEdit.jsx';
import { ProductionActions } from './ProductionActions.jsx';
import { useProduksi, useTanggalProduksi } from './produksiApi.js';
import './produksi.css';

const DAYS_PER_WEEK = 7;
const DAY_DIGITS = 2;
const YEAR_MONTH_LENGTH = 7;
function ProductionCalendar({ bulan, produksi }) {
  const [tahun, month] = bulan.split('-').map(Number);
  const count = new Date(Date.UTC(tahun, month, 0)).getUTCDate();
  const start = (new Date(Date.UTC(tahun, month - 1, 1)).getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  const days = Array.from({ length: start + count }, (_day, index) => index - start + 1);
  return <section className="card"><h2>Kalender produksi</h2><div className="production-calendar-wrap"><div className="production-calendar">
    {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((hari) => <b key={hari}>{hari}</b>)}
    {days.map((day) => {
      if (day < 1) return <span key={day} />;
      const tanggal = `${bulan}-${String(day).padStart(DAY_DIGITS, '0')}`;
      return <div className="production-day" key={day}><b>{day}</b>{produksi.filter((row) => row.mulai <= tanggal && row.selesai >= tanggal).map((row) => <p key={row.id}>{row.kode} · {row.status}</p>)}</div>;
    })}
  </div></div></section>;
}
function ProductionList({ produksi, onEdit }) {
  const columns = [{ key: 'kode', label: 'Kode' }, { key: 'tanggal', label: 'Tanggal' }, { key: 'isi', label: 'Isi' }, { key: 'status', label: 'Keadaan' }, { key: 'aksi', label: 'Aksi' }];
  const rows = produksi.map((row) => ({ id: row.id, kode: row.kode, tanggal: `${row.mulai} – ${row.selesai}`, isi: row.baris.map((baris) => `${baris.nama} ${baris.rencana}`).join(', '), status: row.status, aksi: <ProductionActions produksi={row} onEdit={onEdit} /> }));
  return <section className="card"><h2>Daftar produksi</h2><p>Tidak bisa dihapus. Jumlah jadi yang beda dari rencana wajib diberi alasan.</p><DataTable columns={columns} rows={rows} emptyState="Belum ada produksi yang direncanakan." /></section>;
}
function ProductionMonth({ tanggal }) {
  const [bulan, setBulan] = useState(tanggal.slice(0, YEAR_MONTH_LENGTH));
  const [editing, setEditing] = useState(null);
  const produksi = useProduksi(bulan);
  return <>
    <div className="card"><label>Pilih bulan<input className="input" type="month" value={bulan} onChange={(event) => setBulan(event.target.value)} /></label></div>
    {produksi.isPending && <p>Memuat…</p>}
    {produksi.isError && <p role="alert">Periksa isian.</p>}
    {produksi.data && <><ProductionCalendar bulan={bulan} produksi={produksi.data} /><ProductionList produksi={produksi.data} onEdit={setEditing} /></>}
    <Drawer open={Boolean(editing)} title="Ubah rencana produksi" onClose={() => setEditing(null)}>{editing && <ProductionEdit produksi={editing} onClose={() => setEditing(null)} />}</Drawer>
  </>;
}
export function ProduksiPage() {
  const tanggal = useTanggalProduksi();
  return <><PageHeader eyebrow="Produksi" title="Jadwal dan riwayat produksi" /><div><Link className="button" to="/hitung">Rencana baru</Link></div>
    {tanggal.isPending && <p>Memuat…</p>}{tanggal.isError && <p role="alert">Periksa isian.</p>}
    {tanggal.data && <ProductionMonth tanggal={tanggal.data.data.tanggal} />}
  </>;
}
