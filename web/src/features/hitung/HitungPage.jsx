import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import './hitung.css';
import { Icon } from '../../shared/ui/Icon.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { HITUNG_COPY } from './hitung.copy.js';
import { PlanRowsEditor } from './PlanRowsEditor.jsx';
import { SavePlanButton } from './SavePlanButton.jsx';
import { useHitung, useHitungSources } from './hitungApi.js';
const format = (number) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(number);
function MaterialTable({ hitung }) {
  const quantity = (number) => number == null ? '–' : `${format(number)} kg`;
  return <section className="card hitung-materials">
    <div className="card-h"><div><h2>Bahan yang perlu disiapkan</h2><p className="muted small">Dari resep tiap racikan dan hasil hitung server.</p></div></div>
    <p className="muted small">{format(hitung.totalSachet)} sachet</p>
    <h3>Digiling jadi bubuk</h3>
    <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Tabel bahan dapat digeser"><table className="tbl"><thead><tr><th>Bahan</th><th className="r">Siapkan (mentah)</th><th className="r">Jadi bubuk</th></tr></thead><tbody>
      {hitung.giling.map((row) => <tr key={row.nama}><td><b>{row.nama}</b></td><td className="r num">{quantity(row.mentahKg)}</td><td className="r num muted">{quantity(row.bubukKg)}</td></tr>)}
      {!hitung.giling.length && <tr><td colSpan="3" className="muted">Tidak ada bahan giling.</td></tr>}
    </tbody><tfoot><tr><td>Total digiling</td><td className="r num">{quantity(hitung.mentahKg)}</td><td className="r num">{quantity(hitung.bubukKg)}</td></tr></tfoot></table></div>
    {hitung.luar.length > 0 && <><h3>Tambahan di luar kantong teh</h3>
    <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Tabel bahan dapat digeser"><table className="tbl"><tbody>{hitung.luar.map((row) => <tr key={row.nama}><td><b>{row.nama}</b></td><td className="r num">{quantity(row.kg)}</td></tr>)}{!hitung.luar.length && <tr><td className="muted">Tidak ada tambahan.</td></tr>}</tbody></table></div>
    </>}
    {hitung.kemasan.length > 0 && <><h3>Kemasan</h3><div className="hitung-mini-list">{hitung.kemasan.map((row) => <div key={row.nama}><span>{row.nama}</span><b className="num">{format(row.jumlah)} pcs</b></div>)}</div></>}
  </section>;
}
function formatTanggal(tanggal) {
  if (!tanggal) return 'Belum tersedia';
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date(`${tanggal}T00:00:00Z`));
}
function formatLabelTahap(namaTahap, jumlah, satuan) {
  if (jumlah == null) return namaTahap;
  return `${namaTahap} ${format(jumlah)} ${satuan}`;
}
function WhatsappPlanCopy({ teksWa, children }) {
  const [message, setMessage] = useState('');
  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(teksWa);
      setMessage('Rencana disalin. Tempel di WhatsApp tim produksi.');
    } catch {
      setMessage('Salin manual');
    }
  };
  return (
    <>
      <button type="button" className="btn primary" onClick={copyToClipboard}>
        <Icon name="copy" />Salin rencana untuk WA tim
      </button>
      {children}
      <p role="status">{message}</p>
      {message === 'Salin manual' && (
        <label>
          Tekan lama lalu pilih Salin.
          <textarea className="input" readOnly value={teksWa} />
        </label>
      )}
    </>
  );
}
function ScheduleTimeline({ hitung, mulai, setMulai, children }) {
  return (
    <section className="card hitung-schedule">
      <h2 className="hitung-schedule-title">Jadwal</h2>
      <label>
        Mulai produksi
        <input
          className="input"
          type="date"
          value={mulai || hitung.jadwal.mulai}
          onChange={(event) => setMulai(event.target.value)}
        />
      </label>
      <div className="hitung-mini-list">
        <div><span>{formatLabelTahap('Giling', hitung.mentahKg, 'kg')}</span><b className="num">{hitung.jadwal.hariGiling} hari</b></div>
        <div><span>{formatLabelTahap('Kemas', hitung.totalSachet, 'sachet')}</span><b className="num">{hitung.jadwal.hariKemas} hari</b></div>
        {hitung.jadwal.hari?.length > 0 && <div><span>Total hari kerja</span><b className="num">{hitung.jadwal.hari.length} hari</b></div>}
      </div>
      <div className="callout ok"><div><p className="muted xs">Selesai semua</p><b>{formatTanggal(hitung.jadwal.selesai)}</b></div></div>
      {hitung.jadwal.sampaiTujuan && <div className="callout info"><div><p className="muted xs">Kalau langsung dikirim, sampai tujuan sekitar</p><b>{formatTanggal(hitung.jadwal.sampaiTujuan)}</b></div></div>}
      <details><summary>Lihat cara hitung</summary><p className="muted small">Bahan dan jadwal dihitung server dari resep, kapasitas, susut giling, hari kerja, dan hari libur di Pengaturan.</p>{hitung.jadwal.hari?.map((hari) => <p key={hari.tanggal}>{hari.tanggal}: {hari.kerja.join(', ')}</p>)}</details>
      {hitung.peringatan.map((peringatan) => (
        <p className="callout gold" key={peringatan}>{peringatan}</p>
      ))}
      <WhatsappPlanCopy teksWa={hitung.teksWa}>{children}</WhatsappPlanCopy>
    </section>
  );
}
function buildHitungBody(mulai, sachet, kiloan) {
  return {
    ...(mulai ? { mulai } : {}),
    sachet: sachet
      .filter((row) => Number(row.qty) > 0)
      .map((row) => ({ ...row, qty: Number(row.qty) })),
    kiloan: kiloan
      .filter((row) => Number(row.kg) > 0)
      .map((row) => ({ ...row, ['kg']: Number(row.kg) })),
  };
}
function HitungError({ error }) {
  return <p role="alert">{error.response?.data?.error?.message ?? 'Periksa isian.'}</p>;
}
function HitungEditor({ sources }) {
  const [searchParams] = useSearchParams();
  const recommended = () =>
    sources.saran
      .filter((row) => row.perlu > 0)
      .map((row) => ({ produkId: row.produkId, qty: row.perlu }));
  const [sachet, setSachet] = useState(recommended);
  const [kiloan, setKiloan] = useState([]);
  const [mulai, setMulai] = useState(() => searchParams.get('mulai') ?? '');
  const body = buildHitungBody(mulai, sachet, kiloan);
  const hitung = useHitung(body);
  return (
    <>
      <div className="grid2 hitung-grid"><div className="stack">
      <PlanRowsEditor
        products={sources.produk}
        sachet={sachet}
        setSachet={setSachet}
        kiloan={kiloan}
        setKiloan={setKiloan}
        reset={() => setSachet(recommended())}
      />
      {hitung.data && <MaterialTable hitung={hitung.data} />}
      </div><div className="stack" aria-busy={hitung.isFetching}>
      {hitung.isFetching && <p role="status" className="card">Menghitung ulang bahan dan jadwal…</p>}
      {hitung.isError && <HitungError error={hitung.error} />}
      {hitung.data && (
        <>
          <ScheduleTimeline
            hitung={hitung.data}
            mulai={mulai}
            setMulai={setMulai}
          ><SavePlanButton key={JSON.stringify(body)} body={body} jadwal={hitung.data.jadwal} isFetching={hitung.isFetching} /></ScheduleTimeline>
        </>
      )}
      {!hitung.isEnabled && <section className="card"><h2 className="hitung-schedule-title">Jadwal</h2><p className="muted">Isi jumlah racikan untuk melihat jadwal.</p></section>}
      </div></div>
    </>
  );
}
export function HitungPage() {
  const sources = useHitungSources();
  return (
    <>
      <PageHeader eyebrow="Hitung produksi" title={HITUNG_COPY.title}>
      <p className="lead">
        Isi racikan dan jumlahnya. Angka di bawah dihitung pakai rumus dari
        resep dan kapasitas di Pengaturan, bukan tebakan AI.
      </p></PageHeader>
      {sources.isError && <p role="alert">Periksa isian.</p>}
      {sources.data && <HitungEditor sources={sources.data} />}
    </>
  );
}
