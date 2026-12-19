import { useState } from 'react';
import { toast } from '../../shared/ui/Toaster.jsx';
import { useFulfillment } from './pesananApi.js';

function SendForm({ pending, submit }) {
  const [tanggal, setTanggal] = useState('');
  return <form onSubmit={(event) => { event.preventDefault(); submit({ tanggal }); }}>
    <label>Tanggal kirim<input className="input" type="date" value={tanggal} onChange={(event) => setTanggal(event.target.value)} required /></label>
    <button className="button-primary" type="submit" disabled={pending}>Simpan pengiriman</button>
  </form>;
}
function PaymentForm({ pesanan, pending, submit }) {
  const [tanggal, setTanggal] = useState('');
  const [nominal, setNominal] = useState('');
  const [cara, setCara] = useState('transfer');
  const dibayar = pesanan.pembayaran.reduce((jumlah, row) => jumlah + row.nominal, 0);
  return <form onSubmit={(event) => { event.preventDefault(); submit({ tanggal, nominal: Number(nominal), cara }); }}>
    <p>Total nota: Rp {pesanan.total.toLocaleString('id-ID')}</p><p>Sudah dibayar: Rp {dibayar.toLocaleString('id-ID')}</p><p>Sisa tagihan: Rp {(pesanan.total - dibayar).toLocaleString('id-ID')}</p>
    <label>Tanggal bayar<input className="input" type="date" value={tanggal} onChange={(event) => setTanggal(event.target.value)} required /></label>
    <label>Nominal diterima<input className="input" type="number" min="1" value={nominal} onChange={(event) => setNominal(event.target.value)} required /></label>
    <label>Cara bayar<select className="input" value={cara} onChange={(event) => setCara(event.target.value)}><option value="transfer">Transfer bank</option><option value="tunai">Tunai</option><option value="qris">QRIS</option></select></label>
    <button className="button-primary" type="submit" disabled={pending}>Simpan pembayaran</button>
  </form>;
}
function FulfillmentError({ error }) {
  const problem = error.response?.data?.error;
  return <div role="alert"><p>{problem?.message ?? 'Periksa isian.'}</p>{problem?.detail?.kurang?.map((row) => <p key={row.produkId}>{row.nama}: butuh {row.butuh}, isi {row.isi ?? 'belum dihitung'}, kurang {row.kurang}</p>)}</div>;
}
export function OrderFulfillment({ pesanan }) {
  const [aksi, setAksi] = useState('');
  const save = useFulfillment(pesanan.id);
  if (pesanan.statusKirim === 'batal') return null;
  function submit(body) {
    save.mutate({ aksi, body }, { onSuccess: () => { setAksi(''); toast.success('Perubahan tersimpan.'); } });
  }
  return <>
    {pesanan.statusKirim === 'baru' && <button className="button" onClick={() => setAksi('kirim')}>Tandai dikirim</button>}
    {pesanan.statusBayar !== 'lunas' && <button className="button" onClick={() => setAksi('pembayaran')}>Catat bayar</button>}
    {aksi === 'kirim' && <SendForm pending={save.isPending} submit={submit} />}
    {aksi === 'pembayaran' && <PaymentForm pesanan={pesanan} pending={save.isPending} submit={submit} />}
    {save.isError && <FulfillmentError error={save.error} />}
  </>;
}
