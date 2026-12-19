const format = (number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(number);
export function TopProducts({ rows, jenis }) {
  const max = Math.max(1, ...rows.map((row) => row.qty));
  return (
    <section className="card">
      <h2>{jenis === 'sachet' ? 'Racikan terbanyak' : 'Produk kiloan terbanyak'}</h2>
      <p>Sesuai filter</p>
      {rows.length === 0 && <p>Tidak ada pesanan untuk filter ini.</p>}
      <ul>
        {rows.map((row) => (
          <li key={row.produkId}>
            <span>{row.nama}</span>{' '}
            <meter min="0" max={max} value={row.qty} />{' '}
            <span>{format(row.qty)} {row.unit}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
export function ProductionRhythm({ rhythm }) {
  return (
    <section className="card">
      <h2>Produksi berapa kali sebulan?</h2>
      <p>Berdasarkan pesanan pada periode terpilih: {format(rhythm.total30Hari)} {rhythm.unit}/30 hari.</p>
      {rhythm.pilihan.length === 0 ? <p>Belum ada pesanan untuk filter ini.</p> : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Ritme</th><th>Per kali</th><th>Kemas</th><th>Nunggu di gudang</th></tr></thead>
            <tbody>
              {rhythm.pilihan.map((row) => (
                <tr key={row.kali}>
                  <td>{row.kali}× sebulan {row.disarankan && <span>Disarankan</span>}</td>
                  <td>{format(row.perKali)} {rhythm.unit}</td>
                  <td>{row.hariKemas == null ? '–' : `${row.hariKemas} hari`}</td>
                  <td>{row.umur == null ? '–' : `±${row.umur} hari`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
