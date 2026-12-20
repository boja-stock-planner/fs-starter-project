import { Icon } from '../../shared/ui/Icon.jsx';

const formatNominal = (nilai) => `Rp ${nilai.toLocaleString('id-ID')}`;

export function OrderRows({ produk, jumlah, setJumlah }) {
  const selected = produk.filter((row) => jumlah[row.id] != null || produk.length === 1);
  const available = produk.filter((row) => !selected.includes(row));
  function removeProduk(id) {
    setJumlah((previous) => { const next = { ...previous }; delete next[id]; return next; });
  }
  return <section className="stack order-products">
    {selected.map((row) => <div className="order-product-row" key={row.id}>
      <div><b>{row.nama}</b><p className="muted small">{formatNominal(row.harga)} per {row.jenis === 'sachet' ? 'sachet' : 'kg'}</p></div>
      <label><span className="small">Jumlah {row.jenis === 'sachet' ? 'sachet' : 'kg'}</span><input className="input" aria-label={`Jumlah ${row.nama}`} type="number" min="0" step={row.jenis === 'sachet' ? '1' : 'any'} value={jumlah[row.id] ?? ''} onChange={(event) => setJumlah({ ...jumlah, [row.id]: event.target.value })} /></label>
      <span className="order-product-subtotal">{formatNominal(Number(jumlah[row.id] || 0) * row.harga)}</span>
      {produk.length > 1 && <button className="btn sm ghost" type="button" aria-label={`Hapus ${row.nama}`} onClick={() => removeProduk(row.id)}><Icon name="x" /></button>}
    </div>)}
    {!selected.length && <p className="muted small">Belum ada barang. Pilih racikan di bawah atau isi dari saran.</p>}
    {available.length > 0 && <label>Tambah barang<select className="input" value="" onChange={(event) => { if (event.target.value) setJumlah({ ...jumlah, [event.target.value]: '' }); }}><option value="">Pilih racikan</option>{available.map((row) => <option key={row.id} value={row.id}>{row.nama}</option>)}</select></label>}
  </section>;
}
