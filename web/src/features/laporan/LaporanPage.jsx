import { useState } from 'react';
import './laporan.css';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { ReportSummary, ConcentrationCard } from './ReportSummary.jsx';
import { MonthlyBarChart } from './MonthlyBarChart.jsx';
import { TopProducts, ProductionRhythm } from './AdditionalReports.jsx';
import { useLaporan, usePolaPemesan, useProdukTeratas, useRitmeProduksi } from './laporanApi.js';

const TIMELINE_LEFT_PX = 130;
const TIMELINE_WIDTH_PX = 490;
const TIMELINE_FOOTER_PX = 24;
const TIMELINE_LABEL_PX = 21;
const TIMELINE_LANE_PX = 17;
const TIMELINE_DATE_PX = 18;
const TIMELINE_ROW_HEIGHT = 34;
const PERIOD_OPTIONS = [
  ['all', 'Semua'],
  ['30', '30 hari'],
  ['60', '60 hari'],
  ['90', '90 hari'],
  ['custom', 'Pilih tanggal'],
];
const POLA_LABELS = {
  teratur: 'Teratur',
  cukup_teratur: 'Cukup teratur',
  belum_teratur: 'Belum teratur',
  baru_sekali: 'Baru 1 kali pesan',
  belum_ada: 'Belum ada pesanan',
};
const format = (number) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(number);

function RangeFilter({ filter, setFilter, pemesan }) {
  return (
    <section className="card laporan-filters" aria-label="Filter laporan">
      <div className="laporan-period">
        <span>Periode</span>
        <div role="group" aria-label="Periode">
          {PERIOD_OPTIONS.map(([period, label]) => (
            <button type="button" key={period} aria-pressed={filter.period === period} onClick={() => setFilter({ ...filter, ...selectPeriod(period) })}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <label>
        Pemesan
        <select className="input" value={filter.pemesanId} onChange={(event) => setFilter({ ...filter, pemesanId: event.target.value })}>
          <option value="">Semua pemesan</option>
          {pemesan.filter((row) => row.pemesanId).map((row) => <option key={row.pemesanId} value={row.pemesanId}>{row.nama}</option>)}
        </select>
      </label>
      <label>
        Dari tanggal
        <input className="input" type="date" value={filter.dari} onChange={(event) => setFilter({ ...filter, dari: event.target.value })} />
      </label>
      <label>
        Sampai tanggal
        <input className="input" type="date" value={filter.sampai} onChange={(event) => setFilter({ ...filter, sampai: event.target.value })} />
      </label>
      <div className="laporan-kind">
        <span>Jenis</span>
        <div role="group" aria-label="Jenis">
          <button type="button" aria-pressed={filter.jenis === 'sachet'} onClick={() => setFilter({ ...filter, jenis: 'sachet' })}>Sachet</button>
          <button type="button" aria-pressed={filter.jenis === 'kiloan'} onClick={() => setFilter({ ...filter, jenis: 'kiloan' })}>Kiloan</button>
        </div>
      </div>
    </section>
  );
}

function formatPolaLabel(pola) {
  if (!pola) return '–';
  return POLA_LABELS[pola] ?? pola;
}

function OrderGapDots({ rows }) {
  return (
    <section className="card">
      <div className="card-h">
        <div>
          <h2>Jarak pesan tiap pemesan</h2>
          <p className="small muted">Seluruh riwayat sachet; tidak mengikuti filter tanggal atau jenis.</p>
        </div>
      </div>
      <OrderTimeline rows={rows} />
      <p className="small muted laporan-timeline-legend">Titik = nota. Lingkaran emas = perkiraan pesan berikutnya.</p>
      <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Pola pemesan dapat digeser">
        <table className="tbl">
          <thead><tr><th>Pemesan</th><th>Pola</th><th className="r">Jarak</th><th>Berikutnya</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.pemesanId ?? row.nama}>
                <td><b>{row.nama ?? '–'}</b></td>
                <td className="small">{formatPolaLabel(row.pola)}</td>
                <td className="r num col-nowrap">{row.jarakRata == null ? '–' : `${format(row.jarakRata)} hari`}</td>
                <td className="col-nowrap">{row.berikutnya ?? '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function buildLaporanQuery(filter) {
  return Object.fromEntries(
    Object.entries(filter).filter(([key, value]) => key !== 'period' && value),
  );
}

function LaporanChartsGrid({ jenis, laporan, pola, produk, ritme }) {
  return (
    <div className="laporan-grid">
      {laporan.data && <MonthlyBarChart rows={laporan.data.perBulan} jenis={jenis} />}
      {pola.data && <OrderGapDots rows={pola.data} />}
      {produk.data && <TopProducts rows={produk.data} jenis={jenis} />}
      {ritme.data && <ProductionRhythm rhythm={ritme.data} />}
    </div>
  );
}

export function LaporanPage() {
  const [filter, setFilter] = useState({ dari: '', sampai: '', jenis: 'sachet', period: 'all', pemesanId: '' });
  const query = buildLaporanQuery(filter);
  const laporan = useLaporan(query);
  const pola = usePolaPemesan();
  const produk = useProdukTeratas(query);
  const ritme = useRitmeProduksi(query);
  const hasError = [laporan, pola, produk, ritme].some((request) => request.isError);
  return (
    <>
      <PageHeader eyebrow="Laporan" title="Kondisi bisnis dan pola pesanan">
        <p className="lead">Semua angka dihitung dari pesanan yang tercatat.</p>
      </PageHeader>
      <RangeFilter filter={filter} setFilter={setFilter} pemesan={pola.data ?? []} />
      {laporan.data && <ReportSummary laporan={laporan.data} jenis={filter.jenis} />}
      {hasError && <p role="alert">Laporan belum dapat dimuat. Coba lagi.</p>}
      {laporan.data && <ConcentrationCard kartu={laporan.data.kartu} />}
      <LaporanChartsGrid jenis={filter.jenis} laporan={laporan} pola={pola} produk={produk} ritme={ritme} />
    </>
  );
}

function OrderTimeline({ rows }) {
  const dates = rows.flatMap((row) => [...(row.riwayat ?? []), row.berikutnya].filter(Boolean));
  if (!dates.length) return <p className="small muted">Tanggal riwayat belum tersedia.</p>;
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const timestamps = [...dates, today].map((date) => Date.parse(`${date}T00:00:00Z`));
  const start = Math.min(...timestamps);
  const span = Math.max(1, Math.max(...timestamps) - start);
  const position = (date) => TIMELINE_LEFT_PX + ((Date.parse(`${date}T00:00:00Z`) - start) / span) * TIMELINE_WIDTH_PX;
  return (
    <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Riwayat pesan dapat digeser">
      <svg className="laporan-timeline" viewBox={`0 0 640 ${rows.length * TIMELINE_ROW_HEIGHT + TIMELINE_FOOTER_PX}`} role="img" aria-label="Tanggal pesan tiap pemesan">
        <line className="timeline-today" x1={position(today)} x2={position(today)} y1="0" y2={rows.length * TIMELINE_ROW_HEIGHT}><title>Hari ini: {today}</title></line>
        {rows.map((row, index) => (
          <g key={row.pemesanId ?? row.nama}>
            <text x="0" y={index * TIMELINE_ROW_HEIGHT + TIMELINE_LABEL_PX}>{row.nama}</text>
            <line x1="130" x2="630" y1={index * TIMELINE_ROW_HEIGHT + TIMELINE_LANE_PX} y2={index * TIMELINE_ROW_HEIGHT + TIMELINE_LANE_PX} />
            {(row.riwayat ?? []).map((date) => <circle key={date} cx={position(date)} cy={index * TIMELINE_ROW_HEIGHT + TIMELINE_LANE_PX} r="5"><title>{row.nama}: {date}</title></circle>)}
            {row.berikutnya && <circle className="timeline-next" cx={position(row.berikutnya)} cy={index * TIMELINE_ROW_HEIGHT + TIMELINE_LANE_PX} r="5"><title>Perkiraan berikutnya: {row.berikutnya}</title></circle>}
          </g>
        ))}
        <text x="130" y={rows.length * TIMELINE_ROW_HEIGHT + TIMELINE_DATE_PX}>{dates.toSorted()[0]}</text>
        <text x="630" y={rows.length * TIMELINE_ROW_HEIGHT + TIMELINE_DATE_PX} textAnchor="end">{[...dates, today].toSorted().at(-1)}</text>
      </svg>
    </div>
  );
}

function selectPeriod(period) {
  if (period === 'all' || period === 'custom') return { period, dari: '', sampai: '' };
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const first = new Date(`${today}T00:00:00Z`);
  first.setUTCDate(first.getUTCDate() - Number(period) + 1);
  return { period, dari: first.toISOString().substring(0, 'YYYY-MM-DD'.length), sampai: today };
}
