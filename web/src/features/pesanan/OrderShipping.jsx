import { Link } from 'react-router-dom';
import { formatRupiah } from '../../shared/format.js';
import { useCekOngkir } from './pesananApi.js';

function ShippingChoices({ pilihan, setKurir, setOngkir }) {
  if (!pilihan.length) return <p role="status">Tidak ada tarif tersedia. Isi ongkir manual.</p>;
  return pilihan.map((rate) => <button className="button" type="button" key={`${rate.kurir}-${rate.layanan}`} onClick={() => { setKurir(rate.nama); setOngkir(String(rate.biaya)); }}>{rate.nama} · {formatRupiah(rate.biaya)} · {rate.estimasi}</button>);
}
function ShippingError({ error }) {
  return <div role="alert"><p>{error.response?.data?.error?.message ?? 'Tarif kurir tidak tersedia. Isi ongkir manual.'}</p><Link to="/pengaturan">Atur kota asal dan tujuan di Pengaturan</Link></div>;
}
function ShippingStatus({ cek, isCurrent, setKurir, setOngkir }) {
  if (cek.isPending) return <p role="status">Memeriksa tarif kurir…</p>;
  if (!isCurrent) return null;
  if (cek.isError) return <ShippingError error={cek.error} />;
  if (!cek.data) return null;
  return <>
    <p className="muted small">{cek.data.tujuan} {cek.data.beratKg && `· ${cek.data.beratKg} kg`}</p>
    <ShippingChoices pilihan={cek.data.pilihan} setKurir={setKurir} setOngkir={setOngkir} />
  </>;
}
export function OrderShipping({ pemesanId, baris, kurir, setKurir, ongkir, setOngkir }) {
  const cek = useCekOngkir();
  const isCurrent = JSON.stringify(cek.variables) === JSON.stringify({ pemesanId, baris });
  const isCheckDisabled = !pemesanId || !baris.length || cek.isPending;
  return <section className="stack order-shipping">
    <div className="row"><h3>Pengiriman</h3><button className="button" type="button" disabled={isCheckDisabled} onClick={() => cek.mutate({ pemesanId, baris })}>Cek ongkir</button></div>
    <ShippingStatus cek={cek} isCurrent={isCurrent} setKurir={setKurir} setOngkir={setOngkir} />
    <div className="order-form-pair"><label>Kurir<input className="input" value={kurir} onChange={(event) => setKurir(event.target.value)} /></label>
    <label>Ongkir<input className="input" type="number" min="0" value={ongkir} onChange={(event) => setOngkir(event.target.value)} /></label></div>
  </section>;
}
