import { useState } from 'react';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { HITUNG_COPY } from './hitung.copy.js';
import { PlanRowsEditor } from './PlanRowsEditor.jsx';
import { SavePlanButton } from './SavePlanButton.jsx';
import { useHitung, useHitungSources } from './hitungApi.js';
const format = (number) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(number);
function MaterialTable({ hitung }) {
  return (
    <section className="card">
      <h2>Bahan yang perlu disiapkan</h2>
      <p>{format(hitung.totalSachet)} sachet</p>
      <h3>Digiling jadi bubuk</h3>
      {hitung.giling.map((row) => (
        <p key={row.nama}>
          {row.nama}: {format(row.mentahKg)} kg
        </p>
      ))}
      <h3>Tambahan di luar kantong teh</h3>
      {hitung.luar.map((row) => (
        <p key={row.nama}>
          {row.nama}: {format(row.kg)} kg
        </p>
      ))}
      <h3>Kemasan</h3>
      {hitung.kemasan.map((row) => (
        <p key={row.nama}>
          {row.nama}: {format(row.jumlah)} pcs
        </p>
      ))}
    </section>
  );
}
function ScheduleTimeline({ hitung, mulai, setMulai }) {
  const [message, setMessage] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(hitung.teksWa);
      setMessage('Rencana disalin. Tempel di WhatsApp tim produksi.');
    } catch {
      setMessage('Salin manual');
    }
  };
  return (
    <section className="card">
      <h2>Jadwal</h2>
      <label>
        Mulai produksi
        <input
          className="input"
          type="date"
          value={mulai}
          onChange={(event) => setMulai(event.target.value)}
        />
      </label>
      <p>Giling {hitung.jadwal.hariGiling} hari</p>
      <p>Kemas {hitung.jadwal.hariKemas} hari</p>
      <p>Selesai semua: {hitung.jadwal.selesai}</p>
      {hitung.peringatan.map((peringatan) => (
        <p key={peringatan}>{peringatan}</p>
      ))}
      <button type="button" className="btn" onClick={copy}>
        Salin rencana untuk WA tim
      </button>
      <p role="status">{message}</p>
      {message === 'Salin manual' && (
        <label>
          Tekan lama lalu pilih Salin.
          <textarea className="input" readOnly value={hitung.teksWa} />
        </label>
      )}
    </section>
  );
}
function HitungEditor({ sources }) {
  const recommended = () =>
    sources.saran
      .filter((row) => row.perlu > 0)
      .map((row) => ({ produkId: row.produkId, qty: row.perlu }));
  const [sachet, setSachet] = useState(recommended);
  const [kiloan, setKiloan] = useState([]);
  const [mulai, setMulai] = useState('');
  const body = {
    ...(mulai ? { mulai } : {}),
    sachet: sachet
      .filter((row) => Number(row.qty) > 0)
      .map((row) => ({ ...row, qty: Number(row.qty) })),
    kiloan: kiloan
      .filter((row) => Number(row.kg) > 0)
      .map((row) => ({ ...row, ['kg']: Number(row.kg) })),
  };
  const hitung = useHitung(body);
  return (
    <>
      <PlanRowsEditor
        products={sources.produk}
        sachet={sachet}
        setSachet={setSachet}
        kiloan={kiloan}
        setKiloan={setKiloan}
        reset={() => setSachet(recommended())}
      />
      {hitung.isError && (
        <p role="alert">
          {hitung.error.response?.data?.error?.message ?? 'Periksa isian.'}
        </p>
      )}
      {hitung.data && (
        <>
          <SavePlanButton key={JSON.stringify(body)} body={body} jadwal={hitung.data.jadwal} isFetching={hitung.isFetching} />
          <MaterialTable hitung={hitung.data} />
          <ScheduleTimeline
            hitung={hitung.data}
            mulai={mulai}
            setMulai={setMulai}
          />
        </>
      )}
    </>
  );
}
export function HitungPage() {
  const sources = useHitungSources();
  return (
    <>
      <PageHeader eyebrow="Hitung produksi" title={HITUNG_COPY.title} />
      <p>
        Isi racikan dan jumlahnya. Angka di bawah dihitung pakai rumus dari
        resep dan kapasitas di Pengaturan, bukan tebakan AI.
      </p>
      {sources.isError && <p role="alert">Periksa isian.</p>}
      {sources.data && <HitungEditor sources={sources.data} />}
    </>
  );
}
