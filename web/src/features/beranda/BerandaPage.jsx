import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BERANDA_COPY } from './beranda.copy.js';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { useAiQuestion } from '../../shared/ui/AiQuestionContext.jsx';
import { Icon } from '../../shared/ui/Icon.jsx';
import { useBeranda, useUpcomingOrders, useProductionRhythm, useCalendarMonth } from './berandaApi.js';
import './beranda.css';

const DATE_LENGTH = 10;
const EARLIEST_ORDER_DAYS = -3;
const LATEST_ORDER_DAYS = 14;
const MONTH_LENGTH = 7;
const format = (number) => new Intl.NumberFormat('id-ID').format(number);
const labels = { segera: 'Segera dibuat', perlu: 'Perlu dibuat', aman: 'Aman', lebih: 'Kebanyakan', rencana: 'Sudah direncanakan', belum: 'Belum bisa diperkirakan', 'belum-hitung': 'Isi gudang belum dihitung.' };
function dateLabel(date, options = { day: 'numeric', month: 'short' }) {
  if (!date) return '–';
  return new Intl.DateTimeFormat('id-ID', { ...options, timeZone: 'Asia/Jakarta' }).format(new Date(`${date.slice(0, DATE_LENGTH)}T12:00:00+07:00`));
}
function Status({ status }) {
  return <span className={`chip st-${status}`}>{labels[status]}</span>;
}
function PlanDetails({ row }) {
  return <>{row.mulaiPalingLambat && <span>Mulai paling lambat <b>{dateLabel(row.mulaiPalingLambat)}</b></span>}{row.isi != null && <span>Isi gudang {format(row.isi)}{row.cukupHari != null && `, cukup ±${Math.floor(row.cukupHari)} hari`}</span>}</>;
}
function PlanRow({ row }) {
  const [isOpen, setIsOpen] = useState(false);
  const assistant = useAiQuestion();
  const explanationId = `alasan-${row.produkId}`;
  return <div className="todo-item"><div className="todo-top">
    <div className="todo-name"><b>{row.nama}</b><Status status={row.status} /></div>
    <div className="todo-qty num">{row.perlu == null ? '–' : format(row.perlu)}<small> sachet</small></div>
    <div className="todo-sub">
      <PlanDetails row={row} />
      {row.alasan?.langkah?.length > 0 && <button className="why-toggle" type="button" aria-expanded={isOpen} aria-controls={explanationId} onClick={() => setIsOpen(!isOpen)}>{isOpen ? 'Tutup' : BERANDA_COPY.why}</button>}
    </div>
  </div>{isOpen && <div className="why" id={explanationId}><ul>{row.alasan.langkah.map((langkah) => <li key={langkah}><Icon name="check" /><span>{langkah}</span></li>)}</ul><div className="row why-actions"><Link className="button" to="/hitung">Hitung bahan &amp; jadwal</Link>{assistant && <button className="button" type="button" onClick={() => assistant.openQuestion(`Kenapa ${row.nama} harus dibuat ${format(row.perlu)} sachet?`)}><Icon name="spark" />Tanya AI soal ini</button>}</div></div>}</div>;
}
function PlanList({ produk }) {
  const priority = produk.filter((row) => row.status === 'segera' || row.status === 'perlu');
  return <section className="card" aria-label="Perlu dibuat"><div className="card-h"><div><h2>Perlu dibuat</h2><p className="muted small">Urut dari yang harus dimulai paling dulu</p></div>{priority.length > 0 && <Link className="button button-primary" to="/hitung"><Icon name="calc" /> Rencanakan dari saran ini</Link>}</div>
    {priority.length ? <div className="todo">{priority.map((row) => <PlanRow key={row.produkId} row={row} />)}</div> : <p className="muted">Tidak ada yang perlu dibuat sekarang.</p>}
  </section>;
}
function SafeList({ produk }) {
  const safe = produk.filter((row) => ['aman', 'rencana'].includes(row.status));
  return <section className="card" aria-label="Aman"><div className="card-h"><div><h2>Aman</h2><p className="muted small">Isi gudang cukup sampai produksi berikutnya</p></div></div>{safe.length ? <div className="mini-list">{safe.map((row) => <div className="mini-row" key={row.produkId}><span>{row.nama}</span><span className="row"><span className="muted small">{row.cukupHari != null ? `cukup ±${Math.floor(row.cukupHari)} hari` : ''}</span><Status status={row.status} /></span></div>)}</div> : <p className="muted small">Belum ada racikan yang aman.</p>}</section>;
}
function UncertainList({ produk }) {
  const uncertain = produk.filter((row) => ['belum', 'belum-hitung'].includes(row.status));
  if (!uncertain.length) return null;
  return <section className="card" aria-label="Belum diketahui"><div className="card-h"><div><h2>Belum diketahui</h2><p className="muted small">Perlu data sebelum status dapat dipastikan.</p></div></div><div className="mini-list">{uncertain.map((row) => <div className="mini-row" key={row.produkId}><span>{row.nama}</span><Status status={row.status} /></div>)}</div></section>;
}
function findUpcomingOrders(orders, today) {
  const reference = today || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const referenceMs = Date.parse(`${reference}T00:00:00Z`);
  const DAY_MS = 86400000;
  return (orders ?? []).filter((row) => {
    if (!row.berikutnya) return false;
    const difference = (Date.parse(`${row.berikutnya.slice(0, DATE_LENGTH)}T00:00:00Z`) - referenceMs) / DAY_MS;
    return difference >= EARLIEST_ORDER_DAYS && difference <= LATEST_ORDER_DAYS;
  }).sort((first, second) => first.berikutnya.localeCompare(second.berikutnya));
}
function UpcomingOrders({ pola, today }) {
  const upcoming = findUpcomingOrders(pola.data, today);
  return <section className="card"><div className="card-h"><div><h2>Kemungkinan pesan 14 hari ke depan</h2><p className="muted small">Dari jarak pesan sebelumnya. Perkiraan, bukan janji.</p></div></div>
    {pola.isError && <p role="alert">Pola pemesan gagal dimuat. <button type="button" onClick={() => pola.refetch()}>Coba lagi</button></p>}
    {upcoming.map((row) => <div className="pred-row" key={row.pemesanId}><div className="date-badge"><b>{dateLabel(row.berikutnya, { day: 'numeric' })}</b><span>{dateLabel(row.berikutnya, { month: 'short' })}</span></div><div><b>{row.nama}</b><p className="small muted">{row.jarakRata != null && `Biasanya pesan tiap ±${format(row.jarakRata)} hari. `}{row.terakhir && `Terakhir ${dateLabel(row.terakhir)}.`}</p></div></div>)}
    {pola.data && !upcoming.length && <p className="muted small">Tidak ada pemesan teratur yang jatuh tempo.</p>}
    <Link className="button small upcoming-link" to="/laporan">Lihat pola semua pemesan →</Link>
  </section>;
}
function Kpi({ label, value, detail }) {
  return <div className="kpi"><p className="eyebrow">{label}</p><b className="num">{value}</b>{detail && <p className="xs muted">{detail}</p>}</div>;
}
function Dashboard({ saran, pola, rhythm }) {
  const advice = saran.data?.data;
  const produk = advice?.produk ?? [];
  const priority = produk.filter((row) => ['segera', 'perlu'].includes(row.status));
  const unknownCounts = {
    uncounted: produk.filter((row) => row.status === 'belum-hitung').length,
    unforecasted: produk.filter((row) => row.status === 'belum').length,
  };
  const hasKnownNeed = produk.some((row) => row.perlu != null);
  const forecast = produk.map((row) => row.alasan?.perkiraan).filter((number) => number != null);
  const totalForecast = forecast.length && forecast.length === produk.length ? forecast.reduce((sum, number) => sum + Number(number), 0) : null;
  const total = hasKnownNeed ? priority.reduce((sum, row) => sum + (row.perlu ?? 0), 0) : null;
  const excess = produk.filter((row) => row.status === 'lebih');
  return <>
    <DashboardHeader advice={advice} meta={saran.data?.meta} />
    <DashboardContent saran={saran} pola={pola} rhythm={rhythm} advice={advice} produk={produk} priority={priority} total={total} totalForecast={totalForecast} excess={excess} unknownCounts={unknownCounts} />
  </>;
}

function DashboardHeader({ advice, meta }) {
  return (
    <PageHeader pageTitle="Beranda" eyebrow={advice?.tanggal ? dateLabel(advice.tanggal, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Beranda'} title={BERANDA_COPY.title}>
      {advice && <><p className="lead">{advice.ringkasan}</p><div className="shortcuts"><Link className="button shortcut-primary" to="/pesanan?baru=1"><Icon name="plus" />Catat pesanan</Link><Link className="button on-band" to="/hitung"><Icon name="calc" />Rencanakan produksi</Link><Link className="button on-band" to="/pesanan?kirim=baru"><Icon name="check" />Kirim pesanan</Link></div><div className="dataline"><span>Perkiraan diperbarui: {dateLabel(meta?.perkiraanRun)}</span><span>Isi gudang dihitung: {dateLabel(meta?.hitungRakTerakhir)}</span></div></>}
    </PageHeader>
  );
}

function DashboardContent({ saran, pola, rhythm, advice, produk, priority, total, totalForecast, excess, unknownCounts }) {
  return <>
    {saran.isLoading && <p>Menyiapkan server, tunggu sebentar…</p>}
    {saran.isError && <p role="alert">Periksa isian.</p>}
    {advice && <DashboardCards advice={advice} pola={pola} rhythm={rhythm} produk={produk} priority={priority} total={total} totalForecast={totalForecast} excess={excess} unknownCounts={unknownCounts} />}
  </>;
}

function DashboardCards({ advice, pola, rhythm, produk, priority, total, totalForecast, excess, unknownCounts }) {
    const recommendation = rhythm.data?.pilihan.find((choice) => choice.disarankan);
    const nextOrder = findUpcomingOrders(pola.data, advice.tanggal)[0];
    const rhythmLabel = recommendation ? `${recommendation.kali}× sebulan` : '–';
    return <><DashboardKpis total={total} totalForecast={totalForecast} priority={priority} unknownCounts={unknownCounts} rhythmLabel={rhythmLabel} nextOrder={nextOrder} />
      {unknownCounts.uncounted > 0 && <div className="callout gold">Hitung isi gudang dulu. <Link to="/gudang">Hitung isi gudang</Link></div>}
      <div className="grid2"><div className="stack"><PlanList produk={produk} />{excess.length > 0 && <div className="callout warn"><Icon name="alert" /><span><b>{excess.map((row) => row.nama).join(', ')} kebanyakan.</b> Jangan dibuat dulu, dan kirim sachet yang paling lama lebih dulu.</span></div>}<SafeList produk={produk} /><UncertainList produk={produk} /></div><div className="stack"><TodayTomorrow today={advice.tanggal} /><UpcomingOrders pola={pola} today={advice.tanggal} /><RhythmCard rhythm={rhythm} recommendation={recommendation} rhythmLabel={rhythmLabel} /><Link className="card forecast-link" to="/perkiraan"><span><span className="eyebrow">Perkiraan 30 hari ke depan</span><strong>{totalForecast == null ? '–' : format(totalForecast)}</strong></span><Icon name="arrow" /></Link></div></div></>;
}

function TodayTomorrow({ today }) {
  const tomorrowDate = today ? new Date(`${today}T00:00:00Z`) : null;
  if (tomorrowDate) tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
  const tomorrow = tomorrowDate?.toISOString().slice(0, DATE_LENGTH);
  const month = today?.slice(0, MONTH_LENGTH);
  const nextMonth = tomorrow?.slice(0, MONTH_LENGTH);
  const current = useCalendarMonth(month);
  const next = useCalendarMonth(nextMonth !== month ? nextMonth : undefined);
  const calendars = [current.data, next.data].filter(Boolean);
  const activities = findActivities(calendars, today, tomorrow);
  return <ActivityCard today={today} tomorrow={tomorrow} calendars={calendars} current={current} next={next} month={month} nextMonth={nextMonth} {...activities} />;
}

function findActivities(calendars, today, tomorrow) {
  const orders = calendars.flatMap((calendar) => calendar.pesanan).filter((order) => order.statusKirim === 'baru' && order.tanggal >= today && order.tanggal <= tomorrow);
  const productions = calendars.flatMap((calendar) => calendar.produksi).filter((row, index, rows) => rows.findIndex((other) => other.id === row.id) === index && ['direncanakan', 'dibuat'].includes(row.status) && row.mulai <= tomorrow && (row.selesai ?? row.mulai) >= today);
  const predictions = calendars.flatMap((calendar) => calendar.prediksi).filter((row) => row.tanggal >= today && row.tanggal <= tomorrow);
  const suggestions = calendars.flatMap((calendar) => calendar.saran).filter((row) => row.tanggal >= today && row.tanggal <= tomorrow);
  return { orders, productions, predictions, suggestions };
}

function describeSuggestion(row) {
  if (row.perlu == null) return `Mulai buat ${row.nama}`;
  return `Mulai buat ${row.nama} ${format(row.perlu)} sachet`;
}

function ActivityCard({ today, tomorrow, calendars, current, next, month, nextMonth, orders, productions, predictions, suggestions }) {
  return <section className="card"><div className="card-h"><div><h2>Hari ini &amp; besok</h2><p className="muted small">{dateLabel(today)} – {dateLabel(tomorrow)}</p></div></div>
    {current.isError || next.isError ? <p role="alert">Kegiatan belum bisa dimuat. <button type="button" onClick={() => { current.refetch(); if (nextMonth !== month) next.refetch(); }}>Coba lagi</button></p> : null}
    {productions.map((row) => <Link className="mini-row activity-link" to="/produksi" key={row.id}>{row.kode}: {row.status === 'dibuat' ? 'sedang dibuat' : 'direncanakan'}</Link>)}
    {suggestions.map((row) => <Link className="mini-row activity-link" to="/hitung" key={row.produkId}>{describeSuggestion(row)}</Link>)}
    {orders.map((order) => <Link className="mini-row activity-link" to="/pesanan?kirim=baru" key={order.id}>Kirim pesanan {order.pemesan.nama} No. {order.no}</Link>)}
    {predictions.map((row) => <Link className="mini-row activity-link" to="/laporan" key={row.pemesanId}>{row.nama} kemungkinan pesan {dateLabel(row.tanggal)}</Link>)}
    {calendars.length > 0 && !orders.length && !productions.length && !predictions.length && !suggestions.length && <p className="muted small">Tidak ada kerjaan terjadwal.</p>}
  </section>;
}

function describeNeedTotal(priority, unknownCounts) {
  const known = `${priority.length} racikan`;
  const { uncounted, unforecasted } = unknownCounts;
  if (uncounted > 0 && unforecasted > 0) return `${known}, belum termasuk ${uncounted} racikan yang isi gudangnya belum dihitung dan ${unforecasted} belum bisa diperkirakan`;
  if (uncounted > 0) return `${known}, belum termasuk ${uncounted} racikan yang isi gudangnya belum dihitung`;
  if (unforecasted > 0) return `${known}, belum termasuk ${unforecasted} racikan yang belum bisa diperkirakan`;
  return known;
}

function DashboardKpis({ total, totalForecast, priority, unknownCounts, rhythmLabel, nextOrder }) {
  return <div className="kpis"><Kpi label="Perlu dibuat" value={total == null ? '–' : format(total)} detail={total == null ? null : describeNeedTotal(priority, unknownCounts)} /><Kpi label="Perkiraan 30 hari" value={totalForecast == null ? '–' : format(totalForecast)} detail={totalForecast == null ? null : 'sachet'} /><Kpi label="Ritme disarankan" value={rhythmLabel} detail="Berdasarkan riwayat" /><Kpi label="Pesanan berikutnya" value={nextOrder ? dateLabel(nextOrder.berikutnya) : '–'} detail={nextOrder ? `${nextOrder.nama}, perkiraan` : 'belum ada'} /></div>;
}

function RhythmCard({ rhythm, recommendation, rhythmLabel }) {
  return <section className="card rhythm"><p className="eyebrow">Ritme produksi yang disarankan</p><p className="rhythm-number">{rhythmLabel}</p><p className="muted small">Berdasarkan riwayat pesanan{recommendation && `, sekitar ${format(Math.round(recommendation.perKali))} per kali`}.</p>{rhythm.isError && <button type="button" onClick={() => rhythm.refetch()}>Coba lagi</button>}<Link className="button" to="/laporan">Lihat ritme</Link></section>;
}

export function BerandaPage() {
  const saran = useBeranda();
  const pola = useUpcomingOrders();
  const rhythm = useProductionRhythm();
  return <Dashboard saran={saran} pola={pola} rhythm={rhythm} />;
}
