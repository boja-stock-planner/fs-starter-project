import { formatDesimal, formatRupiah, formatTanggalSingkat } from '../../shared/format.js';
export function InvoiceView({ pesanan }) {
  const dibayar = pesanan.pembayaran.reduce((jumlah, row) => jumlah + row.nominal, 0);
  const subtotal = pesanan.baris.reduce((jumlah, row) => jumlah + row.qty * row.harga, 0);
  return <section className="invoice-print">
    <header className="invoice-heading"><img src="/boja.png" alt="Boja Bhumi" /><div><h2>Nota No. {pesanan.no}</h2><p>{formatTanggalSingkat(pesanan.tanggal)}</p></div></header>
    <p>Kepada: <b>{pesanan.pemesan.nama}</b></p>
    {pesanan.statusKirim === 'batal' && <p className="invoice-status" role="status">Dibatalkan</p>}
    <div className="invoice-scroll"><table className="invoice-table"><thead><tr><th>Barang</th><th>Jumlah</th><th>Harga</th><th>Subtotal</th></tr></thead><tbody>
      {pesanan.baris.map((row) => <tr key={row.produkId}><td>{row.nama}</td><td>{formatDesimal(row.qty)} {row.unit}</td><td>{formatRupiah(row.harga)}</td><td>{formatRupiah(row.qty * row.harga)}</td></tr>)}
    </tbody><tfoot>
      <tr><td colSpan="3">Subtotal barang</td><td>{formatRupiah(subtotal)}</td></tr>
      {pesanan.diskon > 0 && <tr><td colSpan="3">Diskon</td><td>−{formatRupiah(pesanan.diskon)}</td></tr>}
      {pesanan.ongkir > 0 && <tr><td colSpan="3">Ongkir {pesanan.kurir && `· ${pesanan.kurir}`}</td><td>{formatRupiah(pesanan.ongkir)}</td></tr>}
      <tr className="invoice-total"><td colSpan="3"><b>Total</b></td><td><b>{formatRupiah(pesanan.total)}</b></td></tr>
    </tfoot></table></div>
    <div className="invoice-payment"><p>Sudah dibayar <b>{formatRupiah(dibayar)}</b></p><p>Sisa tagihan <b>{formatRupiah(Math.max(0, pesanan.total - dibayar))}</b></p></div>
    {pesanan.statusBayar === 'lunas' && pesanan.statusKirim !== 'batal' && <p className="invoice-status">LUNAS</p>}
    {pesanan.pembayaran.map((row, index) => <p key={`${row.tanggal}-${index}`}>Pembayaran {formatTanggalSingkat(row.tanggal)}: {formatRupiah(row.nominal)} · {row.cara}</p>)}
    {pesanan.catatan && <p>Catatan: {pesanan.catatan}</p>}
  </section>;
}
