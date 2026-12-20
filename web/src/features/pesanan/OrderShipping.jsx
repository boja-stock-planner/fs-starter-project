import { useState } from 'react';
import { useCekOngkir } from './pesananApi.js';

function ShippingChoices({ pilihan, setKurir, setOngkir }) {
  if (!pilihan.length) return <p>Tidak ada tarif tersedia. Isi ongkir manual.</p>;
  return pilihan.map((rate) => <button className="button" type="button" key={`${rate.kurir}-${rate.layanan}`} onClick={() => { setKurir(rate.nama); setOngkir(String(rate.biaya)); }}>{rate.nama} · Rp {rate.biaya.toLocaleString('id-ID')} · {rate.estimasi}</button>);
}
function ShippingError({ error }) {
  return <p role="alert">{error.response?.data?.error?.message ?? 'Tarif kurir tidak tersedia. Isi ongkir manual.'}</p>;
}
export function OrderShipping({ pemesanId, baris, kurir, setKurir, ongkir, setOngkir }) {
  const cek = useCekOngkir();
  const [checkedKey, setCheckedKey] = useState('');
  const currentKey = JSON.stringify([pemesanId, baris]);
  return <section className="stack">
    <h3>Pengiriman</h3>
    <button className="button" type="button" disabled={!pemesanId || !baris.length || cek.isPending} onClick={() => cek.mutate({ pemesanId, baris }, { onSuccess: () => setCheckedKey(currentKey) })}>Cek ongkir</button>
    {cek.isError && <ShippingError error={cek.error} />}
    {cek.data && checkedKey === currentKey && <ShippingChoices pilihan={cek.data.pilihan} setKurir={setKurir} setOngkir={setOngkir} />}
    <label>Kurir<input className="input" value={kurir} onChange={(event) => setKurir(event.target.value)} /></label>
    <label>Ongkir<input className="input" type="number" min="0" value={ongkir} onChange={(event) => setOngkir(event.target.value)} /></label>
  </section>;
}
