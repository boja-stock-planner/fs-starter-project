import { useState } from 'react';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import {
  usePerkiraan,
  usePerkiraanDetail,
  useRefreshPerkiraan,
} from './perkiraanApi.js';
const format = (number) => new Intl.NumberFormat('id-ID').format(number);
function ForecastDrawer({ id, onClose }) {
  const detail = usePerkiraanDetail(id);
  if (!id) return null;
  return (
    <div className="drawer-bg">
      <div className="drawer" role="dialog" aria-label={`Detail ${id}`}>
        <button onClick={onClose} aria-label="Tutup">
          ×
        </button>
        <h2>Perkiraan 30 hari ke depan</h2>
        {detail.isLoading && <p>Menyiapkan server, tunggu sebentar…</p>}
        {detail.isError && <p role="alert">Periksa isian.</p>}
        {detail.data && (
          <>
            <h3>{detail.data.nama}</h3>
            <p>
              ±{format(detail.data.perkiraan)} sachet, antara{' '}
              {format(detail.data.bawah)}–{format(detail.data.atas)}
            </p>
            <h3>Kenapa angkanya segini</h3>
            <ul>
              {detail.data.alasan.map((alasan) => (
                <li key={alasan}>{alasan}</li>
              ))}
            </ul>
            <h3>Riwayat pesanan</h3>
            {detail.data.riwayat.map((row) => (
              <p key={row.bulan}>
                {row.bulan}: {format(row.sachet)} sachet
              </p>
            ))}
            <p>
              Dari uji ke data lama, perkiraan biasanya meleset ±
              {detail.data.mae == null ? '–' : format(detail.data.mae)} sachet
              per bulan.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
function ForecastRow({ row, open }) {
  return (
    <button className="pcard" type="button" onClick={() => open(row.produkId)}>
      <b>{row.nama}</b>
      {row.tren?.label && <span>{row.tren.label}</span>}
      {row.perkiraan == null ? (
        <p>{row.pesan}</p>
      ) : (
        <>
          <p>±{format(row.perkiraan)} sachet</p>
          <p>
            antara {format(row.bawah)}–{format(row.atas)} · biasanya meleset ±
            {row.mae == null ? '–' : format(row.mae)}
          </p>
        </>
      )}
    </button>
  );
}
function ForecastContent({ forecast, open }) {
  const data = forecast.data?.data;
  if (forecast.isLoading) return <p>Menyiapkan server, tunggu sebentar…</p>;
  if (forecast.isError) return <p role="alert">Periksa isian.</p>;
  if (!data?.run) return <p>Belum bisa diperkirakan</p>;
  return (
    <>
      <p>{data.run.dataSampai}</p>
      {data.run.model === 'mock' && (
        <p>Perkiraan contoh, belum dari model DS</p>
      )}
      {forecast.data.meta.basi && <p>Perkiraan belum diperbarui.</p>}
      <div className="pred-grid">
        {data.produk.map((row) => (
          <ForecastRow key={row.produkId} row={row} open={open} />
        ))}
      </div>
    </>
  );
}
export function PerkiraanPage() {
  const forecast = usePerkiraan();
  const refresh = useRefreshPerkiraan();
  const [selected, setSelected] = useState(null);
  const total = forecast.data?.data?.total;
  return (
    <>
      <PageHeader
        eyebrow="Perkiraan pesanan"
        title={
          total
            ? `30 hari ke depan: ±${format(total.perkiraan)} sachet`
            : 'Perkiraan pesanan'
        }
      />
      <button
        className="btn"
        type="button"
        disabled={refresh.isPending}
        onClick={() => refresh.mutate()}
      >
        Perbarui perkiraan
      </button>
      {refresh.isError && (
        <p role="alert">{refresh.error.response?.data?.error?.message}</p>
      )}
      <ForecastContent forecast={forecast} open={setSelected} />
      <ForecastDrawer id={selected} onClose={() => setSelected(null)} />
    </>
  );
}
