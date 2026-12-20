import { useState } from 'react';
import { useLacak, useResi } from './pesananApi.js';

export function ResiFields({ kurir, setKurir, resi, setResi }) {
  return <>
    <label>Kurir resi<select className="input" value={kurir} onChange={(event) => setKurir(event.target.value)}><option value="jne">JNE</option><option value="jnt">J&amp;T</option><option value="sicepat">SiCepat</option></select></label>
    <label>Nomor resi<input className="input" value={resi} onChange={(event) => setResi(event.target.value)} /></label>
  </>;
}
function TrackingResult({ tracking }) {
  if (tracking.isError) return <p role="alert">{tracking.error.response?.data?.error?.message ?? 'Posisi paket belum tersedia.'}</p>;
  if (!tracking.data) return null;
  return <div><p>Diperbarui: {new Date(tracking.data.diperbarui).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB</p>{tracking.data.riwayat.map((entry, index) => <p key={`${entry.waktu}-${index}`}>{entry.ket} · {entry.lokasi} · {entry.waktu}</p>)}</div>;
}
function ResiError({ error }) {
  return <p role="alert">{error.response?.data?.error?.message ?? 'Resi belum tersimpan.'}</p>;
}
function EditResi({ pesanan }) {
  const [kurir, setKurir] = useState(pesanan.kurirKode ?? 'jne');
  const [resi, setResi] = useState(pesanan.resi ?? '');
  const save = useResi(pesanan.id);
  return <>
    <form className="drawer-form" onSubmit={(event) => { event.preventDefault(); save.mutate({ kurir, resi }); }}>
      <ResiFields kurir={kurir} setKurir={setKurir} resi={resi} setResi={setResi} />
      <div className="drawer-actions"><button className="button" type="submit" disabled={!resi.trim() || save.isPending}>Simpan resi</button></div>
    </form>
    {save.isError && <ResiError error={save.error} />}
  </>;
}
export function OrderTracking({ pesanan }) {
  const tracking = useLacak(pesanan.id);
  return <section className="stack">
    <EditResi pesanan={pesanan} />
    {pesanan.resi && <button className="button" type="button" disabled={tracking.isPending} onClick={() => tracking.mutate()}>Cek posisi paket</button>}
    <TrackingResult tracking={tracking} />
  </section>;
}
