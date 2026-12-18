import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BERANDA_COPY } from './beranda.copy.js';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { useBeranda, useUpcomingOrders } from './berandaApi.js';
const format = (number) => new Intl.NumberFormat('id-ID').format(number);
function WhyPanel({ row, close }) {
  if (!row) return null;
  return (
    <div className="drawer-bg">
      <section className="drawer" role="dialog" aria-label={row.nama}>
        <button type="button" onClick={close} aria-label="Tutup">
          ×
        </button>
        <h2>{row.nama}</h2>
        <ul>
          {row.alasan.langkah.map((langkah) => (
            <li key={langkah}>{langkah}</li>
          ))}
        </ul>
        <Link to="/hitung">Hitung bahan &amp; jadwal</Link>
      </section>
    </div>
  );
}
function describeStatus(row) {
  if (row.status === 'belum-hitung') return 'Isi gudang belum dihitung.';
  if (row.status === 'belum') return 'Belum bisa diperkirakan';
  const labels = {
    segera: 'Segera dibuat',
    perlu: 'Perlu dibuat',
    aman: 'Aman',
    lebih: 'Kebanyakan',
    rencana: 'Sudah direncanakan',
  };
  return `${row.perlu == null ? '–' : format(row.perlu)} sachet · ${labels[row.status] ?? ''}`;
}
function PlanList({ produk, open }) {
  return (
    <section className="card">
      <h2>Perlu dibuat</h2>
      <p>Urut dari yang harus dimulai paling dulu</p>
      {produk.map((row) => (
        <div key={row.produkId}>
          <h3>{row.nama}</h3>
          <p>{describeStatus(row)}</p>
          {row.alasan.langkah.length > 0 && (
            <button type="button" onClick={() => open(row)}>
              {BERANDA_COPY.why}
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
function UpcomingOrders() {
  const pola = useUpcomingOrders();
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const HARI_KE_DEPAN = 14;
  const DAY_MS = 86400000;
  const upcoming = (pola.data ?? []).filter((row) => {
    const date = new Date(`${row.berikutnya}T00:00:00Z`);
    return (
      row.berikutnya &&
      date >= today &&
      date.getTime() <= today.getTime() + HARI_KE_DEPAN * DAY_MS
    );
  });
  return (
    <section className="card">
      <h2>Kemungkinan pesan 14 hari ke depan</h2>
      <p>Dari jarak pesan sebelumnya. Perkiraan, bukan janji.</p>
      {pola.isError && <p role="alert">Periksa isian.</p>}
      {upcoming.map((row) => (
        <p key={row.pemesanId}>
          {row.nama} · {row.berikutnya}
        </p>
      ))}
      {pola.data && !upcoming.length && (
        <p>Tidak ada pemesan teratur yang jatuh tempo.</p>
      )}
    </section>
  );
}
export function BerandaPage() {
  const saran = useBeranda();
  const [selected, setSelected] = useState(null);
  return (
    <>
      <PageHeader eyebrow="Beranda" title={BERANDA_COPY.title} />
      {saran.isLoading && <p>Menyiapkan server, tunggu sebentar…</p>}
      {saran.isError && <p role="alert">Periksa isian.</p>}
      {saran.data && (
        <>
          <p>{saran.data.data.ringkasan}</p>
          <Link to="/hitung">Rencanakan produksi</Link>
          <PlanList produk={saran.data.data.produk} open={setSelected} />
          <UpcomingOrders />
        </>
      )}
      <WhyPanel row={selected} close={() => setSelected(null)} />
    </>
  );
}
