const CHART_VIEW_WIDTH = 540;
const CHART_VIEW_HEIGHT = 184;
const CHART_BASELINE_PX = 152;
const CHART_HEIGHT_PX = 132;
const CHART_LEFT_PX = 56;
const CHART_WIDTH_PX = 468;
const CHART_LABEL_Y_PX = 174;
const MAX_MONTH_LABELS = 6;
const MAX_BAR_WIDTH_PX = 56;
const BAR_WIDTH_RATIO = 0.6;
const BAR_RADIUS_MAX_PX = 4;
const HALF = 0.5;
const AXIS_TEXT_OFFSET_PX = 4;
const AXIS_LABEL_X_PX = 50;
const format = (number) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(number);

function shortMonth(bulan) {
  return new Intl.DateTimeFormat('id-ID', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(`${bulan}-01T00:00:00Z`));
}

function describeMonth(row, field) {
  const amount = row[field] == null ? 'Belum tersedia' : `${format(row[field])} ${field}`;
  return `${row.bulan}: ${amount}`;
}

function ChartSvg({ rows, field }) {
  const max = Math.max(1, ...rows.map((row) => row[field] ?? 0));
  const labelStep = Math.max(1, Math.ceil(rows.length / MAX_MONTH_LABELS));
  const spacing = CHART_WIDTH_PX / rows.length;
  const barWidth = Math.min(MAX_BAR_WIDTH_PX, spacing * BAR_WIDTH_RATIO);
  const barRadius = Math.min(BAR_RADIUS_MAX_PX, barWidth * HALF);
  return (
    <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Grafik bulanan dapat digeser">
      <svg
        className="laporan-chart"
        viewBox={`0 0 ${CHART_VIEW_WIDTH} ${CHART_VIEW_HEIGHT}`}
        role="img"
        aria-label="Jumlah pesanan per bulan"
        aria-describedby="laporan-chart-description"
      >
        <desc id="laporan-chart-description">
          {rows.map((row) => describeMonth(row, field)).join('; ')}
        </desc>
        {[0, HALF, 1].map((fraction) => (
          <g key={fraction}>
            <line
              x1={CHART_LEFT_PX}
              x2={CHART_VIEW_WIDTH}
              y1={CHART_BASELINE_PX - fraction * CHART_HEIGHT_PX}
              y2={CHART_BASELINE_PX - fraction * CHART_HEIGHT_PX}
            />
            <text
              x={AXIS_LABEL_X_PX}
              y={CHART_BASELINE_PX + AXIS_TEXT_OFFSET_PX - fraction * CHART_HEIGHT_PX}
              textAnchor="end"
            >
              {format(max * fraction)}
            </text>
          </g>
        ))}
        {rows.map((row, index) => {
          const center = CHART_LEFT_PX + (index + HALF) * spacing;
          const height = ((row[field] ?? 0) / max) * CHART_HEIGHT_PX;
          return (
            <g key={row.bulan}>
              <rect
                x={center - barWidth * HALF}
                y={CHART_BASELINE_PX - height}
                width={barWidth}
                height={height}
                rx={barRadius}
              />
              {index % labelStep === 0 && (
                <text className="chart-x-label" x={center} y={CHART_LABEL_Y_PX} textAnchor="middle">
                  {shortMonth(row.bulan)}
                </text>
              )}
              <title>{describeMonth(row, field)}</title>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function MonthlyBarChart({ rows, jenis }) {
  const field = jenis === 'sachet' ? 'sachet' : 'kg';
  return (
    <section className="card">
      <div className="card-h">
        <div>
          <h2>{jenis === 'sachet' ? 'Sachet per bulan' : 'Kiloan per bulan'}</h2>
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="muted small">Belum ada.</p>
      ) : (
        <>
          <ChartSvg rows={rows} field={field} />
          <details className="laporan-month-detail">
            <summary>Lihat angka per bulan</summary>
            <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Rincian bulanan dapat digeser">
              <table className="tbl" aria-label="Rincian pesanan per bulan">
                <thead>
                  <tr>
                    <th>Bulan</th>
                    <th className="r">{field === 'sachet' ? 'Sachet' : 'Kg'}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.bulan}>
                      <td>{row.bulan}</td>
                      <td className="r num">{row[field] == null ? '–' : format(row[field])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
