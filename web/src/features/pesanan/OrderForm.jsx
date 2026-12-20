import { useRef, useState } from 'react';
import { Icon } from '../../shared/ui/Icon.jsx';
import { OrderRows } from './OrderRows.jsx';
import { OrderShipping } from './OrderShipping.jsx';
import { useCreatePesanan, usePilihanPesanan, useSaranPesanan } from './pesananApi.js';

const KELIPATAN_SACHET = 500;
const PERSEN_PENUH = 100;
const orderRows = (jumlah) => Object.entries(jumlah).filter(([, qty]) => Number(qty) > 0).map(([produkId, qty]) => ({ produkId, qty: Number(qty) }));
const formatNominal = (nilai) => `Rp ${nilai.toLocaleString('id-ID')}`;

function calculatePreviewSummary({ produk, jumlah, diskon, satuan, ongkir }) {
  const subtotal = produk.reduce((total, row) => total + Number(jumlah[row.id] || 0) * row.harga, 0);
  const nilaiDiskon = Math.max(0, Number(diskon || 0));
  const potongan = satuan === '%' ? Math.floor((subtotal * nilaiDiskon) / PERSEN_PENUH) : Math.floor(nilaiDiskon);
  const biayaOngkir = Math.max(0, Number(ongkir || 0));
  return { subtotal, potongan, biayaOngkir, total: Math.max(0, subtotal - potongan + biayaOngkir) };
}
function OrderPriceSummary({ summary }) {
  return <div className="order-price-summary">
    <p><span>Subtotal barang</span><b className="num">{formatNominal(summary.subtotal)}</b></p>
    {summary.potongan > 0 && <p><span>Diskon</span><b className="num">−{formatNominal(summary.potongan)}</b></p>}
    {summary.biayaOngkir > 0 && <p><span>Ongkir</span><b className="num">{formatNominal(summary.biayaOngkir)}</b></p>}
    <p className="order-price-total"><span>Total</span><b className="num">{formatNominal(summary.total)}</b></p>
  </div>;
}
function OrderSaveError({ save }) {
  if (!save.isError) return null;
  return <p role="alert">{save.error.response?.data?.error?.message ?? 'Periksa isian.'}</p>;
}
function SaranControls({ disabled, notice, onRequest }) {
  return <div className="stack order-saran-block">
    <div><button className="btn sm" type="button" disabled={disabled} onClick={onRequest}><Icon name="spark" />Isi dari saran</button></div>
    {notice.text && <p role={notice.type}>{notice.text}</p>}
  </div>;
}
function SachetMultipleWarnings({ produk, jumlah }) {
  const warnings = produk.filter((row) => row.jenis === 'sachet' && Number(jumlah[row.id]) > 0 && Number(jumlah[row.id]) % KELIPATAN_SACHET !== 0);
  return warnings.map((row) => <p className="xs muted" key={row.id}>{row.nama}: {jumlah[row.id]} bukan kelipatan {KELIPATAN_SACHET}.</p>);
}
function OrderDetailSections({ produk, jumlah, setJumlah, saranProps, diskonProps, summary }) {
  return <>
    <section className="stack order-section">
      <h3>Barang</h3>
      <SaranControls {...saranProps} />
      <OrderRows produk={produk} jumlah={jumlah} setJumlah={setJumlah} />
      <SachetMultipleWarnings produk={produk} jumlah={jumlah} />
    </section>
    <div className="order-form-pair">
      <label>Diskon<input className="input" type="number" min="0" value={diskonProps.diskon} onChange={(event) => diskonProps.setDiskon(event.target.value)} /></label>
      <label>Satuan diskon<select className="input" value={diskonProps.satuan} onChange={(event) => diskonProps.setSatuan(event.target.value)}><option value="rp">Rp</option><option value="%">%</option></select></label>
    </div>
    <label>Catatan<input className="input" value={diskonProps.catatan} onChange={(event) => diskonProps.setCatatan(event.target.value)} /></label>
    <OrderPriceSummary summary={summary} />
  </>;
}
function useOrderSuggestion(pemesanId, setJumlah) {
  const saran = useSaranPesanan();
  const [draftVersion, setDraftVersion] = useState(0);
  const [pendingSaranVersion, setPendingSaranVersion] = useState(null);
  const [saranNotice, setSaranNotice] = useState({ type: '', text: '' });
  const draftVersionRef = useRef(0);
  function bumpDraft() {
    draftVersionRef.current += 1;
    setDraftVersion(draftVersionRef.current);
    setSaranNotice({ type: '', text: '' });
  }
  function requestSaran() {
    const requestVersion = draftVersionRef.current;
    setPendingSaranVersion(requestVersion);
    saran.mutate(pemesanId, {
      onSuccess: (pesanan) => {
        if (draftVersionRef.current !== requestVersion) return;
        setPendingSaranVersion(null);
        setJumlah(Object.fromEntries(pesanan.baris.map((row) => [row.produkId, row.qty])));
        setSaranNotice({ type: 'status', text: pesanan.dasar });
      },
      onError: () => {
        if (draftVersionRef.current !== requestVersion) return;
        setPendingSaranVersion(null);
        setSaranNotice({ type: 'alert', text: 'Periksa isian.' });
      },
    });
  }
  return { draftVersion, pendingSaranVersion, saranNotice, bumpDraft, requestSaran };
}
function useOrderForm(onSaved) {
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
  const { draftVersion, pendingSaranVersion, saranNotice, bumpDraft, requestSaran } = useOrderSuggestion(pemesanId, setJumlah);
  function updateJumlah(nextValue) {
    bumpDraft();
    setJumlah(nextValue);
  }
  function submit(event) {
    event.preventDefault();
    save.mutate({ kunci, pesanan: { pemesanId, tanggal, baris: orderRows(jumlah), kurir, ongkir: Number(ongkir), diskon: { nilai: Number(diskon), satuan }, catatan } }, { onSuccess: onSaved });
  }
  return { pilihan, save, pemesanId, setPemesanId, tanggal, setTanggal, jumlah, updateJumlah, kurir, setKurir, ongkir, setOngkir, diskon, setDiskon, satuan, setSatuan, catatan, setCatatan, draftVersion, pendingSaranVersion, saranNotice, bumpDraft, requestSaran, submit };
}
export function OrderForm({ onSaved }) {
  const { pilihan, save, pemesanId, setPemesanId, tanggal, setTanggal, jumlah, updateJumlah, kurir, setKurir, ongkir, setOngkir, diskon, setDiskon, satuan, setSatuan, catatan, setCatatan, draftVersion, pendingSaranVersion, saranNotice, bumpDraft, requestSaran, submit } = useOrderForm(onSaved);
  if (pilihan.isPending) return <p role="status">Memuat…</p>;
  if (pilihan.isError) return <p role="alert">Periksa isian.</p>;
  const baris = orderRows(jumlah);
  const summary = calculatePreviewSummary({ produk: pilihan.data.produk, jumlah, diskon, satuan, ongkir });
  return <form className="drawer-form order-form" onSubmit={submit}>
    <div className="order-form-pair">
      <label>Pemesan<select className="input" value={pemesanId} onChange={(event) => { bumpDraft(); setPemesanId(event.target.value); }} required><option value="">Pilih pemesan</option>{pilihan.data.pemesan.map((row) => <option key={row.id} value={row.id}>{row.nama}</option>)}</select></label>
      <label>Tanggal pesan<input className="input" type="date" value={tanggal} onChange={(event) => { bumpDraft(); setTanggal(event.target.value); }} required /></label>
    </div>
    {pemesanId ? <OrderDetailSections produk={pilihan.data.produk} jumlah={jumlah} setJumlah={updateJumlah} saranProps={{ disabled: pendingSaranVersion === draftVersion, notice: saranNotice, onRequest: requestSaran }} diskonProps={{ diskon, setDiskon, satuan, setSatuan, catatan, setCatatan }} summary={summary} /> : <p className="muted small">Pilih pemesan dahulu untuk menambahkan barang dan melihat ringkasan harga.</p>}
    <OrderShipping pemesanId={pemesanId} baris={baris} kurir={kurir} setKurir={setKurir} ongkir={ongkir} setOngkir={setOngkir} />
    <OrderSaveError save={save} />
    <div className="drawer-actions"><button className="btn primary" type="submit" disabled={save.isPending}>Simpan pesanan</button></div>
  </form>;
}
