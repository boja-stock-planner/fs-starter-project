import { useRef, useState } from 'react';
import { toast } from '../../shared/ui/Toaster.jsx';
import { OrderTracking, ResiFields } from './OrderTracking.jsx';
import { useFulfillment, useResi } from './pesananApi.js';

function SendForm({ pending, submit }) {
  const [tanggal, setTanggal] = useState('');
  const [kurir, setKurir] = useState('jne');
  const [resi, setResi] = useState('');
  return <form className="drawer-form" onSubmit={(event) => { event.preventDefault(); submit({ tanggal, tracking: resi.trim() ? { kurir, resi: resi.trim() } : null }); }}>
    <label>Tanggal kirim<input className="input" type="date" value={tanggal} onChange={(event) => setTanggal(event.target.value)} required /></label>
    <ResiFields kurir={kurir} setKurir={setKurir} resi={resi} setResi={setResi} />
    <div className="drawer-actions"><button className="button-primary" type="submit" disabled={pending}>Simpan pengiriman</button></div>
  </form>;
}
function readPaymentDraft(storageKey) {
  try {
    return JSON.parse(localStorage.getItem(storageKey) || 'null');
  } catch {
    return null;
  }
}
function PaymentForm({ pesanan, pending, submit }) {
  const storageKey = `pembayaran-draft:${pesanan.id}`;
  const [draft] = useState(() => readPaymentDraft(storageKey));
  const [tanggal, setTanggal] = useState(draft?.tanggal ?? '');
  const [nominal, setNominal] = useState(draft?.nominal ?? '');
  const [cara, setCara] = useState(draft?.cara ?? 'transfer');
  const attemptKeyRef = useRef(draft ? { signature: JSON.stringify({ tanggal: draft.tanggal, nominal: Number(draft.nominal), cara: draft.cara }), kunci: draft.kunci } : { signature: '', kunci: '' });
  const dibayar = pesanan.pembayaran.reduce((jumlah, row) => jumlah + row.nominal, 0);
  const sisa = Math.max(0, pesanan.total - dibayar);
  function handleSubmit(event) {
    event.preventDefault();
    const payload = { tanggal, nominal: Number(nominal), cara };
    const signature = JSON.stringify(payload);
    if (attemptKeyRef.current.signature !== signature) attemptKeyRef.current = { signature, kunci: crypto.randomUUID() };
    localStorage.setItem(storageKey, JSON.stringify({ ...payload, kunci: attemptKeyRef.current.kunci }));
    submit({ ...payload, kunci: attemptKeyRef.current.kunci });
  }
  return <form className="drawer-form" onSubmit={handleSubmit}>
    <div className="order-payment-summary">
      <p><span>Total nota</span><b className="num">Rp {pesanan.total.toLocaleString('id-ID')}</b></p>
      <p><span>Sudah dibayar</span><b className="num">Rp {dibayar.toLocaleString('id-ID')}</b></p>
      <p className="order-payment-remaining"><span>Sisa tagihan</span><b className="num">Rp {sisa.toLocaleString('id-ID')}</b></p>
    </div>
    <label>Tanggal bayar<input className="input" type="date" value={tanggal} onChange={(event) => setTanggal(event.target.value)} required /></label>
    <label>Nominal diterima<input className="input" type="number" min="1" value={nominal} onChange={(event) => setNominal(event.target.value)} required /></label>
    <label>Cara bayar<select className="input" value={cara} onChange={(event) => setCara(event.target.value)}><option value="transfer">Transfer bank</option><option value="tunai">Tunai</option><option value="qris">QRIS</option></select></label>
    <div className="drawer-actions"><button className="button-primary" type="submit" disabled={pending}>Simpan pembayaran</button></div>
  </form>;
}
function FulfillmentError({ error }) {
  const problem = error.response?.data?.error;
  return <div role="alert"><p>{problem?.message ?? 'Periksa isian.'}</p>{problem?.detail?.kurang?.map((row) => <p key={row.produkId}>{row.nama}: butuh {row.butuh}, isi {row.isi ?? 'belum dihitung'}, kurang {row.kurang}</p>)}</div>;
}
function TrackingSection({ pesanan }) {
  if (pesanan.statusKirim !== 'dikirim') return null;
  return <OrderTracking key={`${pesanan.id}-${pesanan.resi}`} pesanan={pesanan} />;
}
function FulfillmentButtons({ pesanan, onSelect }) {
  return <div className="drawer-actions">
    {pesanan.statusKirim === 'baru' && <button className="button" onClick={() => onSelect('kirim')}>Tandai dikirim</button>}
    {(pesanan.statusBayar !== 'lunas' || readPaymentDraft(`pembayaran-draft:${pesanan.id}`)) && <button className="button" onClick={() => onSelect('pembayaran')}>Catat bayar</button>}
  </div>;
}
export function OrderFulfillment({ pesanan, initialAction = '' }) {
  const [aksi, setAksi] = useState(initialAction);
  const save = useFulfillment(pesanan.id);
  const resi = useResi(pesanan.id);
  if (pesanan.statusKirim === 'batal') return null;
  function submit(body) {
    const { tracking, kunci, ...request } = body;
    save.mutate({ aksi, body: request, kunci }, { onSuccess: () => { if (aksi === 'pembayaran') localStorage.removeItem(`pembayaran-draft:${pesanan.id}`); if (tracking) resi.mutate(tracking); setAksi(''); toast.success('Perubahan tersimpan.'); } });
  }
  return <>
    <FulfillmentButtons pesanan={pesanan} onSelect={setAksi} />
    {aksi === 'kirim' && <SendForm pending={save.isPending} submit={submit} />}
    {aksi === 'pembayaran' && <PaymentForm pesanan={pesanan} pending={save.isPending} submit={submit} />}
    {save.isError && <FulfillmentError error={save.error} />}
    {resi.isError && <p role="alert">Pengiriman tersimpan, tetapi resi belum tersimpan. Simpan lagi di bawah.</p>}
    <TrackingSection pesanan={pesanan} />
  </>;
}
