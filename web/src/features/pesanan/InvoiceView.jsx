const rupiah = (jumlah) => `Rp ${new Intl.NumberFormat('id-ID').format(jumlah)}`;
export function InvoiceView({ pesanan }) {
  return <section className="invoice-print">
    <h2>Nota No. {pesanan.no}</h2><p>{pesanan.tanggal}</p><p>Kepada: <b>{pesanan.pemesan.nama}</b></p>
    <table className="invoice-table"><thead><tr><th>Barang</th><th>Jumlah</th><th>Harga</th><th>Subtotal</th></tr></thead><tbody>
      {pesanan.baris.map((row) => <tr key={row.produkId}><td>{row.nama}</td><td>{row.qty} {row.unit}</td><td>{rupiah(row.harga)}</td><td>{rupiah(row.qty * row.harga)}</td></tr>)}
    </tbody></table>
    <p>Diskon {rupiah(pesanan.diskon)} · Ongkir {rupiah(pesanan.ongkir)}</p><p><b>Total {rupiah(pesanan.total)}</b></p>
    {pesanan.pembayaran.map((row, index) => <p key={`${row.tanggal}-${index}`}>Pembayaran {row.tanggal}: {rupiah(row.nominal)} · {row.cara}</p>)}
    {pesanan.catatan && <p>Catatan: {pesanan.catatan}</p>}
  </section>;
}
