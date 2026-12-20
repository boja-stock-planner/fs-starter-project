import { useAiQuestion } from '../../shared/ui/AiQuestionContext.jsx';
import { Drawer } from '../../shared/ui/Drawer.jsx';
import { Icon } from '../../shared/ui/Icon.jsx';
import { usePerkiraanDetail } from './perkiraanApi.js';

const CHART_WIDTH = 520;
const CHART_HEIGHT = 180;
const CHART_BASELINE = 150;
const CHART_BAR_HEIGHT = 128;
const CHART_LABEL_Y = 172;
const CHART_BAR_RATIO = 0.6;
const CHART_MAX_BAR_WIDTH = 56;
const CHART_RADIUS_MAX = 4;
const HALF = 0.5;
const MAX_HISTORY_TICKS = 6;
const format = (number) => (number == null ? '–' : new Intl.NumberFormat('id-ID').format(number));

function formatMonthLabel(bulan) {
  if (!/^\d{4}-\d{2}$/.test(bulan)) return bulan;
  return new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit', timeZone: 'UTC' })
    .format(new Date(`${bulan}-01T00:00:00Z`));
}

export function ForecastRange({ bawah, atas }) {
  if (bawah == null || atas == null) return <>Kisaran belum tersedia</>;
  return <>antara {format(bawah)}–{format(atas)}</>;
}

export function ForecastError({ mae }) {
  if (mae == null) return <>Galat belum tersedia</>;
  return <>biasanya meleset ±{format(mae)} sachet per bulan</>;
}

function ForecastHistory({ rows, forecast }) {
  const columns = [
    ...rows.map((row) => ({ label: formatMonthLabel(row.bulan), raw: row.bulan, qty: row.sachet ?? 0 })),
    { label: '30 hr', raw: '30 hari', qty: forecast.perkiraan ?? 0 },
  ];
  const maximum = Math.max(1, forecast.atas ?? 0, ...columns.map((column) => column.qty));
  const spacing = CHART_WIDTH / columns.length;
  const barWidth = Math.min(CHART_MAX_BAR_WIDTH, spacing * CHART_BAR_RATIO);
  const barRadius = Math.min(CHART_RADIUS_MAX, barWidth * HALF);
  const step = Math.max(1, Math.ceil(columns.length / MAX_HISTORY_TICKS));
  const forecastCenter = (columns.length - HALF) * spacing;
  const position = (qty) => CHART_BASELINE - (qty / maximum) * CHART_BAR_HEIGHT;
  return (
    <figure className="card forecast-history">
      <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Grafik riwayat pesanan dapat digeser">
        <svg viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`} role="img" aria-label="Riwayat pesanan dan perkiraan 30 hari" aria-describedby="forecast-chart-description">
          <desc id="forecast-chart-description">{columns.map((column) => `${column.raw}: ${format(column.qty)} sachet`).join('; ')}</desc>
          <line x1="0" x2={CHART_WIDTH} y1={CHART_BASELINE} y2={CHART_BASELINE} className="chart-axis" />
          {columns.map((column, index) => {
            const center = (index + HALF) * spacing;
            const isLast = index === columns.length - 1;
            const showTick = isLast || index % step === 0;
            return (
              <g key={column.raw}>
                <rect x={center - barWidth * HALF} y={position(column.qty)} width={barWidth} height={CHART_BASELINE - position(column.qty)} rx={barRadius} className={isLast ? 'forecast-bar' : 'history-bar'} />
                {showTick && <text x={center} y={CHART_LABEL_Y} textAnchor="middle">{column.label}</text>}
                <title>{column.raw}: {format(column.qty)} sachet</title>
              </g>
            );
          })}
          {forecast.bawah != null && forecast.atas != null && <line x1={forecastCenter} x2={forecastCenter} y1={position(forecast.bawah)} y2={position(forecast.atas)} className="forecast-range" />}
        </svg>
      </div>
      <figcaption className="xs muted">Batang hijau tua = perkiraan, garis emas = kisaran.</figcaption>
    </figure>
  );
}

function ForecastDrawerContent({ detail, id, assistant, onClose }) {
  if (detail.isLoading) return <p className="muted">Menyiapkan server, tunggu sebentar…</p>;
  if (detail.isError) return <p role="alert">Periksa isian.</p>;
  if (!detail.data) return null;
  const label = detail.data.nama ?? id;
  return (
    <>
      <div className="forecast-drawer-hero">
        <strong className="num">±{format(detail.data.perkiraan)}</strong>
        <span className="muted">sachet, <ForecastRange {...detail.data} /></span>
      </div>
      <ForecastHistory rows={detail.data.riwayat} forecast={detail.data} />
      {detail.data.alasan.length > 0 && (
        <section className="forecast-drawer-section">
          <h3>Kenapa angkanya segini</h3>
          <div className="forecast-why">
            <ul>{detail.data.alasan.map((alasan) => <li key={alasan}><Icon name="check" /><span>{alasan}</span></li>)}</ul>
          </div>
        </section>
      )}
      <section className="card forecast-quality-card">
        <h3>Seberapa bisa dipercaya?</h3>
        <p className="small muted"><ForecastError mae={detail.data.mae} /></p>
      </section>
      <section className="forecast-drawer-section">
        <h3>Riwayat pesanan</h3>
        <div className="forecast-history-list">
          {detail.data.riwayat.map((row) => <p key={row.bulan} className="small">{row.bulan}: <b className="num">{format(row.sachet)} sachet</b></p>)}
        </div>
      </section>
      {assistant && (
        <div className="drawer-actions">
          <button className="btn ai-btn" type="button" onClick={() => { onClose(); assistant.openQuestion(`Seberapa bisa dipercaya perkiraan ${label}?`); }}>
            <Icon name="spark" />Tanya AI soal {label}
          </button>
        </div>
      )}
    </>
  );
}

export function ForecastDrawer({ id, onClose }) {
  const detail = usePerkiraanDetail(id);
  const assistant = useAiQuestion();
  if (!id) return null;
  return (
    <Drawer open={Boolean(id)} title="Perkiraan 30 hari ke depan" description={detail.data?.nama} onClose={onClose}>
      <ForecastDrawerContent detail={detail} id={id} assistant={assistant} onClose={onClose} />
    </Drawer>
  );
}
