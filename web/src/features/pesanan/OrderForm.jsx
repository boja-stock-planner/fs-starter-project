import { useState } from 'react';
import { useCreatePesanan, usePilihanPesanan, useSaranPesanan } from './pesananApi.js';

const KELIPATAN_SACHET = 500;

function SaranButton({ pemesanId, setJumlah }) {
  const saran = useSaranPesanan();
  return <>
    <button className="button" type="button" disabled={!pemesanId || saran.isPending} onClick={() => saran.mutate(pemesanId, { onSuccess: (pesanan) => setJumlah(Object.fromEntries(pesanan.baris.map((row) => [row.produkId, row.qty]))) })}>Isi dari saran</button>
    {saran.data && <p role="status">{saran.data.dasar}</p>}
    {saran.isError && <p role="alert">Periksa isian.</p>}
  </>;
}
export function OrderForm({ onSaved }) {
  const pilihan = usePilihanPesanan();
  const save = useCreatePesanan();
  const [kunci] = useState(() => crypto.randomUUID());
  const [pemesanId, setPemesanId] = useState('');
  const [tanggal, setTanggal] = useState('');
  const [jumlah, setJumlah] = useState({});
  const [kurir, setKurir] = useState('');
  const [ongkir, setOngkir] = useState('0');
  const [diskon, setDiskon] = useState('0');
  const [satuan, setSatuan] = useState('rp');
  const [catatan, setCatatan] = useState('');
  function submit(event) {
    event.preventDefault();
    const baris = Object.entries(jumlah).filter(([, qty]) => Number(qty) > 0).map(([produkId, qty]) => ({ produkId, qty: Number(qty) }));
    save.mutate({ kunci, pesanan: { pemesanId, tanggal, baris, kurir, ongkir: Number(ongkir), diskon: { nilai: Number(diskon), satuan }, catatan } }, { onSuccess: onSaved });
  }
  if (pilihan.isPending) return <p>Memuat…</p>;
  if (pilihan.isError) return <p role="alert">Periksa isian.</p>;
  return <form className="stack" onSubmit={submit}>
    <label>Pemesan<select className="input" value={pemesanId} onChange={(event) => setPemesanId(event.target.value)} required><option value="">Pilih pemesan</option>{pilihan.data.pemesan.map((row) => <option key={row.id} value={row.id}>{row.nama}</option>)}</select></label>
    <label>Tanggal pesan<input className="input" type="date" value={tanggal} onChange={(event) => setTanggal(event.target.value)} required /></label>
    <h3>Barang</h3>
    <SaranButton pemesanId={pemesanId} setJumlah={setJumlah} />
    {pilihan.data.produk.map((row) => <label key={row.id}>{row.nama} · Rp {row.harga}<input className="input" aria-label={`Jumlah ${row.nama}`} type="number" min="0" step={row.jenis === 'sachet' ? '1' : 'any'} value={jumlah[row.id] ?? ''} onChange={(event) => setJumlah({ ...jumlah, [row.id]: event.target.value })} /></label>)}
    {pilihan.data.produk.filter((row) => row.jenis === 'sachet' && Number(jumlah[row.id]) > 0 && Number(jumlah[row.id]) % KELIPATAN_SACHET !== 0).map((row) => <p key={row.id}>{row.nama}: {jumlah[row.id]} bukan kelipatan {KELIPATAN_SACHET}.</p>)}
    <label>Kurir<input className="input" value={kurir} onChange={(event) => setKurir(event.target.value)} /></label>
    <label>Ongkir<input className="input" type="number" min="0" value={ongkir} onChange={(event) => setOngkir(event.target.value)} /></label>
    <label>Diskon<input className="input" type="number" min="0" value={diskon} onChange={(event) => setDiskon(event.target.value)} /></label>
    <label>Satuan diskon<select className="input" value={satuan} onChange={(event) => setSatuan(event.target.value)}><option value="rp">Rp</option><option value="%">%</option></select></label>
    <label>Catatan<input className="input" value={catatan} onChange={(event) => setCatatan(event.target.value)} /></label>
    {save.isError && <p role="alert">{save.error.response?.data?.error?.message ?? 'Periksa isian.'}</p>}
    <button className="button-primary" type="submit" disabled={save.isPending}>Simpan pesanan</button>
  </form>;
}
