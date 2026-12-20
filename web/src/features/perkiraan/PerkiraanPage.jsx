import { useState } from 'react';
import './perkiraan.css';
import { Icon } from '../../shared/ui/Icon.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { usePerkiraan, useRefreshPerkiraan } from './perkiraanApi.js';
import { ForecastDrawer, ForecastRange, ForecastError } from './ForecastDrawer.jsx';

const TREND_META = {
  naik: { className: 'up', symbol: '▲' },
  turun: { className: 'down', symbol: '▼' },
};
const format = (number) => (number == null ? '–' : new Intl.NumberFormat('id-ID').format(number));

function TrendBadge({ tren }) {
  if (!tren?.label) return null;
  const style = TREND_META[tren.arah] ?? { className: 'flat', symbol: '●' };
  return <span className={`forecast-trend ${style.className}`}>{style.symbol} {tren.label}</span>;
}

function ForecastRow({ row, open }) {
  if (row.perkiraan == null) {
    return (
      <article className="pcard forecast-card forecast-card-static">
        <div className="forecast-card-head">
          <b>{row.nama}</b>
          <span className="chip st-belum">Belum bisa diperkirakan</span>
        </div>
        <p className="small muted">{row.pesan || 'Data belum cukup untuk diperkirakan.'}</p>
      </article>
    );
  }
  return (
    <button className="pcard forecast-card" type="button" onClick={() => open(row.produkId)}>
      <div className="forecast-card-head">
        <b>{row.nama}</b>
        <TrendBadge tren={row.tren} />
      </div>
      <div>
        <span className="forecast-number num">±{format(row.perkiraan)}</span>{' '}
        <span className="small muted">sachet</span>
      </div>
      <p className="small muted num">
        <ForecastRange {...row} /> · <ForecastError mae={row.mae} />
      </p>
    </button>
  );
}

function ForecastNotices({ model, basi }) {
  if (model !== 'mock' && !basi) return null;
  return (
    <div className="callout gold">
      <Icon name="alert" />
      <div className="small">
        {model === 'mock' && <p>Perkiraan contoh, belum dari model DS</p>}
        {basi && <p>Perkiraan belum diperbarui.</p>}
      </div>
    </div>
  );
}

function ForecastContent({ forecast, open }) {
  const data = forecast.data?.data;
  if (forecast.isLoading) return <section className="card"><p className="muted">Menyiapkan server, tunggu sebentar…</p></section>;
  if (forecast.isError) return <div className="callout err" role="alert"><Icon name="alert" /><span>Periksa isian.</span></div>;
  if (!data?.run) return <section className="card"><p className="muted">Belum bisa diperkirakan</p></section>;
  return (
    <>
      <div className="callout info">
        <Icon name="info" />
        <p className="small">Perkiraan memiliki ketidakpastian. Perhatikan kisaran dan biasanya meleset pada setiap racikan.</p>
      </div>
      <ForecastNotices model={data.run.model} basi={forecast.data.meta.basi} />
      <div className="pred-grid">
        {data.produk.map((row) => <ForecastRow key={row.produkId} row={row} open={open} />)}
      </div>
    </>
  );
}

function forecastTitle(total) {
  if (total?.perkiraan == null) return 'Perkiraan pesanan';
  return `30 hari ke depan: ±${format(total.perkiraan)} sachet`;
}

function ForecastMetadata({ forecast }) {
  const run = forecast.data?.data?.run;
  if (!run) return null;
  return <p className="forecast-meta">{run.dataSampai ? `Data pesanan s.d. ${run.dataSampai}` : 'Batas data pesanan belum tersedia.'}</p>;
}

export function PerkiraanPage() {
  const forecast = usePerkiraan();
  const refresh = useRefreshPerkiraan();
  const [selected, setSelected] = useState(null);
  const total = forecast.data?.data?.total;
  return (
    <>
      <PageHeader eyebrow="Perkiraan pesanan" title={forecastTitle(total)}>
        <p className="lead">Perkiraan berdasarkan riwayat pesanan yang tercatat.</p>
        <div className="row perkiraan-actions">
          <button className="btn on-band" type="button" disabled={refresh.isPending} onClick={() => refresh.mutate()}>
            Perbarui perkiraan
          </button>
          <ForecastMetadata forecast={forecast} />
        </div>
      </PageHeader>
      {refresh.isError && (
        <div className="callout err" role="alert">
          <Icon name="alert" />
          <span>{refresh.error.response?.data?.error?.message}</span>
        </div>
      )}
      <ForecastContent forecast={forecast} open={setSelected} />
      <ForecastDrawer id={selected} onClose={() => setSelected(null)} />
    </>
  );
}
