import { usePerkiraan } from './perkiraanApi.js';
const PERSEN = 100;
export function KualitasPanel() {
  const forecast = usePerkiraan();
  const run = forecast.data?.data?.run;
  return (
    <>
      <section className="card">
        <h2>Perkiraan pesanan per racikan</h2>
        <p>Dibandingkan dengan ukuran yang sama. Makin kecil makin baik.</p>
        {run && (
          <p>
            {run.model} · % meleset (WAPE):{' '}
            {run.wape == null ? '–' : `${Math.round(run.wape * PERSEN)}%`} ·
            Dipakai
          </p>
        )}
        {run?.model === 'mock' && <p>Perkiraan contoh, belum dari model DS</p>}
      </section>
      <section className="card">
        <h2>Penggolong pertanyaan Tanya AI</h2>
      </section>
    </>
  );
}
