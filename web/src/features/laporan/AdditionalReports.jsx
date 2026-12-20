const PERSEN = 100;
const format = (number) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(number);

function describeRhythmBasis(rhythm) {
  if (rhythm.total30Hari == null) return 'Belum ada ringkasan 30 hari pada periode terpilih.';
  const unit = rhythm.unit || 'sachet';
  return `Berdasarkan pesanan pada periode terpilih: ${format(rhythm.total30Hari)} ${unit}/30 hari.`;
}

function formatPerKali(perKali, unit) {
  if (perKali == null) return '–';
  return unit ? `${format(perKali)} ${unit}` : format(perKali);
}

export function TopProducts({ rows, jenis }) {
  const max = Math.max(1, ...rows.map((row) => row.qty ?? 0));
  return (
    <section className="card">
      <div className="card-h">
        <div>
          <h2>{jenis === 'sachet' ? 'Racikan terbanyak' : 'Produk kiloan terbanyak'}</h2>
          <p className="muted small">Sesuai filter</p>
        </div>
      </div>
      {rows.length === 0 && <p className="muted small">Tidak ada pesanan untuk filter ini.</p>}
      {rows.length > 0 && (
        <ul className="laporan-products">
          {rows.map((row) => (
            <li key={row.produkId}>
              <span className="laporan-product-name">{row.nama ?? '–'}</span>
              <span className="laporan-product-qty r num col-nowrap">
                {row.qty == null ? '–' : `${format(row.qty)}${row.unit ? ` ${row.unit}` : ''}`}
              </span>
              <span className="laporan-track">
                <span style={{ width: `${((row.qty ?? 0) / max) * PERSEN}%` }} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function ProductionRhythm({ rhythm }) {
  return (
    <section className="card">
      <div className="card-h">
        <div>
          <h2>Produksi berapa kali sebulan?</h2>
          <p className="muted small">{describeRhythmBasis(rhythm)}</p>
        </div>
      </div>
      {rhythm.pilihan.length === 0 ? (
        <p className="muted small">Belum ada pesanan untuk filter ini.</p>
      ) : (
        <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Ritme produksi dapat digeser">
          <table className="tbl">
            <thead>
              <tr>
                <th>Ritme</th>
                <th className="r">Per kali</th>
                <th className="r">Kemas</th>
                <th className="r">Nunggu di gudang</th>
              </tr>
            </thead>
            <tbody>
              {rhythm.pilihan.map((row) => (
                <tr key={row.kali} className={row.disarankan ? 'laporan-recommended' : undefined}>
                  <td className="col-nowrap">
                    <span className="laporan-rhythm-label">
                      <b>{row.kali}× sebulan</b>
                      {row.disarankan && <span className="chip st-aman">Disarankan</span>}
                    </span>
                  </td>
                  <td className="r num col-nowrap">{formatPerKali(row.perKali, rhythm.unit)}</td>
                  <td className="r num col-nowrap">{row.hariKemas == null ? '–' : `${row.hariKemas} hari`}</td>
                  <td className="r num col-nowrap">{row.umur == null ? '–' : `±${row.umur} hari`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
