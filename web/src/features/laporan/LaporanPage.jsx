import { useState } from 'react';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { TopProducts, ProductionRhythm } from './AdditionalReports.jsx';
import { useLaporan, usePolaPemesan, useProdukTeratas, useRitmeProduksi } from './laporanApi.js';
const format = (number) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(number);
function RangeFilter({ filter, setFilter }) {
  return (
    <section className="card">
      <h2>Rentang tanggal</h2>
      <label>
        Dari tanggal
        <input
          className="input"
          type="date"
          value={filter.dari}
          onChange={(event) =>
            setFilter({ ...filter, dari: event.target.value })
          }
        />
      </label>
      <label>
        Sampai tanggal
        <input
          className="input"
          type="date"
          value={filter.sampai}
          onChange={(event) =>
            setFilter({ ...filter, sampai: event.target.value })
          }
        />
      </label>
      <div role="group" aria-label="Jenis">
        <button
          type="button"
          aria-pressed={filter.jenis === 'sachet'}
          onClick={() => setFilter({ ...filter, jenis: 'sachet' })}
        >
          Sachet
        </button>
        <button
          type="button"
          aria-pressed={filter.jenis === 'kiloan'}
          onClick={() => setFilter({ ...filter, jenis: 'kiloan' })}
        >
          Kiloan
        </button>
      </div>
    </section>
  );
}
function MonthlyBarChart({ rows, jenis }) {
  const key = jenis === 'sachet' ? 'sachet' : 'kg';
  const max = Math.max(1, ...rows.map((row) => row[key]));
  return (
    <section className="card">
      <h2>{jenis === 'sachet' ? 'Sachet per bulan' : 'Kiloan per bulan'}</h2>
      {rows.length === 0 && <p>Belum ada.</p>}
      <ul>
        {rows.map((row) => (
          <li key={row.bulan}>
            <span>{row.bulan}</span>{' '}
            <meter min="0" max={max} value={row[key]} />{' '}
            <span>
              {format(row[key])} {key}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
function OrderGapDots({ rows }) {
  return (
    <section className="card">
      <h2>Jarak pesan tiap pemesan</h2>
      <p>Titik = nota. Lingkaran emas = perkiraan pesan berikutnya.</p>
      <table className="tbl">
        <thead>
          <tr>
            <th>Pemesan</th>
            <th>Pola</th>
            <th>Jarak</th>
            <th>Berikutnya</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.pemesanId}>
              <td>
                {row.nama}
                <div>
                  {(row.riwayat ?? []).map((tanggal) => (
                    <span key={tanggal} title={tanggal} aria-label={tanggal}>
                      ●{' '}
                    </span>
                  ))}
                </div>
              </td>
              <td>{row.pola}</td>
              <td>
                {row.jarakRata == null ? '–' : `${format(row.jarakRata)} hari`}
              </td>
              <td>{row.berikutnya ?? '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
function ConcentrationCard({ kartu }) {
  return (
    <section className="card">
      <h2>Wawasan bisnis</h2>
      <p>Omzet: {format(kartu.omzetBulanIni ?? 0)}</p>
      <p>
        Belum lunas: {kartu.belumLunas ? format(kartu.belumLunas.nominal) : '–'}
      </p>
      <p>
        Uang tertahan di gudang:{' '}
        {kartu.uangDiGudang == null ? '–' : format(kartu.uangDiGudang)}
      </p>
      <p>Ketergantungan pemesan: {kartu.pemesanTerbesar?.nama ?? '–'}</p>
    </section>
  );
}
export function LaporanPage() {
  const [filter, setFilter] = useState({
    dari: '',
    sampai: '',
    jenis: 'sachet',
  });
  const query = Object.fromEntries(
    Object.entries(filter).filter(([, value]) => value),
  );
  const laporan = useLaporan(query);
  const pola = usePolaPemesan();
  const produk = useProdukTeratas(query);
  const ritme = useRitmeProduksi(query);
  const hasError = [laporan, pola, produk, ritme].some((request) => request.isError);
  return (
    <>
      <PageHeader eyebrow="Laporan" title="Kondisi bisnis dan pola pesanan" />
      <RangeFilter filter={filter} setFilter={setFilter} />
      {hasError && <p role="alert">Periksa isian.</p>}
      {laporan.data && (
        <>
          <ConcentrationCard kartu={laporan.data.kartu} />
          <MonthlyBarChart rows={laporan.data.perBulan} jenis={filter.jenis} />
        </>
      )}
      {pola.data && <OrderGapDots rows={pola.data} />}
      {produk.data && <TopProducts rows={produk.data} jenis={filter.jenis} />}
      {ritme.data && <ProductionRhythm rhythm={ritme.data} />}
    </>
  );
}
