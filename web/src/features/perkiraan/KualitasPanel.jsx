import { Icon } from '../../shared/ui/Icon.jsx';
import { usePerkiraan } from './perkiraanApi.js';

const PERSEN = 100;

function QualityResults({ forecast, run }) {
  if (forecast.isPending || forecast.isError) return null;
  if (!run) return <p className="muted small">Belum ada hasil perkiraan untuk dinilai.</p>;
  return (
    <>
      <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Kualitas perkiraan dapat digeser">
        <table className="tbl">
          <thead>
            <tr>
              <th>Cara menghitung</th>
              <th className="r">% meleset (WAPE)</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><b>{run.model}</b></td>
              <td className="r num col-nowrap">
                {run.wape == null ? 'Belum tersedia' : `${Math.round(run.wape * PERSEN)}%`}
              </td>
              <td className="col-nowrap"><span className="chip st-aman">Dipakai</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      {run.model === 'mock' && (
        <p className="small muted kualitas-note">Perkiraan contoh, belum dari model DS</p>
      )}
    </>
  );
}

export function KualitasPanel() {
  const forecast = usePerkiraan();
  const run = forecast.data?.data?.run;
  return (
    <>
      <div className="callout info">
        <Icon name="info" />
        <p className="small">Kualitas ditampilkan dari hasil perkiraan yang tersedia. Metrik pembanding dan data uji tim belum tersedia.</p>
      </div>
      <section className="card">
        <div className="card-h">
          <div>
            <h2>Kualitas perkiraan keseluruhan</h2>
            <p className="small muted">Galat seluruh racikan pada hasil perkiraan ini. Makin kecil makin baik.</p>
          </div>
        </div>
        {forecast.isPending && <p role="status" className="muted small">Memuat kualitas perkiraan…</p>}
        {forecast.isError && (
          <p role="alert">
            Kualitas perkiraan gagal dimuat.{' '}
            <button className="button" type="button" onClick={() => forecast.refetch()}>Coba lagi</button>
          </p>
        )}
        <QualityResults forecast={forecast} run={run} />
      </section>
      <section className="card">
        <div className="card-h">
          <div>
            <h2>Penggolong pertanyaan Tanya AI</h2>
            <p className="small muted">Metrik model penggolong dan F1 dari data uji belum tersedia.</p>
          </div>
        </div>
      </section>
    </>
  );
}
