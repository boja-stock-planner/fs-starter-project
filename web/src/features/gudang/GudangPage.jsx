import { useState } from 'react';
import './gudang.css';
import { Icon } from '../../shared/ui/Icon.jsx';
import { formatAngka } from '../../shared/format.js';
import { StatusChip } from '../../shared/ui/StatusChip.jsx';
import { GUDANG_COPY } from './gudang.copy.js';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { useGudang, useProdukGudang, useSaveCount, useSaranGudang } from './gudangApi.js';

function LastCountInfo({ gudang }) {
  return (
    <p className="dataline">
      {gudang.sudahPernahDihitung
        ? `${GUDANG_COPY.last}: ${new Date(gudang.hitungTerakhir).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`
        : GUDANG_COPY.empty}
    </p>
  );
}
function ReasonDialog({ alasan, setAlasan, isRequired }) {
  return (
    <label className="gudang-reason">
      Alasan selisih <span>(wajib kalau hasil hitung beda dari catatan)</span>
      <textarea
        className="input"
        required={isRequired}
        value={alasan}
        onChange={(event) => setAlasan(event.target.value)}
        placeholder="mis. 2 dus dibawa ke kafe"
      />
    </label>
  );
}
function StockStatus({ saran, produkId }) {
  const status = saran?.find((entry) => entry.produkId === produkId)?.status;
  return status ? <StatusChip status={status} /> : <span className="muted">Belum tersedia</span>;
}
function CountInputs({ produk, stock, counts, updateCount, saran }) {
  const knownStock = produk.map((row) => stock.get(row.id)?.isi).filter((isi) => isi != null);
  const totalStock = knownStock.length ? knownStock.reduce((total, isi) => total + isi, 0) : null;
  return (
    <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Tabel hitung rak dapat digeser">
      <table className="tbl">
        <thead>
          <tr>
            <th>Racikan</th>
            <th className="r">Menurut catatan</th>
            <th className="r">Hasil hitung rak</th>
            <th className="r">Cukup untuk</th><th>Keadaan</th>
          </tr>
        </thead>
        <tbody>
          {produk.map((row) => (
            <tr key={row.id}>
              <td><b>{row.nama}</b></td>
              <td className="r num">{formatAngka(stock.get(row.id)?.isi)}</td>
              <td className="r">
                <input
                  className="input qty num"
                  aria-label={row.nama}
                  type="number"
                  min="0"
                  step="1"
                  value={counts[row.id] ?? ''}
                  onChange={(event) => updateCount(row.id, event.target.value)}
                />
              </td>
              <td className="r num muted">
                {stock.get(row.id)?.cukupHari == null
                  ? '–'
                  : `±${Math.floor(stock.get(row.id).cukupHari)} hari`}
              </td>
              <td><StockStatus saran={saran} produkId={row.id} /></td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td>Total</td><td className="r num">{formatAngka(totalStock)}</td><td /><td /><td /></tr></tfoot>
      </table>
    </div>
  );
}
function StockCountForm({ produk, gudang, saran }) {
  const updateCount = (id, value) =>
    setCounts((previous) => ({ ...previous, [id]: value }));
  const [counts, setCounts] = useState({});
  const [alasan, setAlasan] = useState('');
  const [reasonError, setReasonError] = useState(false);
  const save = useSaveCount();
  const stock = new Map(gudang.produk.map((row) => [row.produkId, row]));
  const needsReason = produk.some(
    (row) =>
      counts[row.id] !== undefined &&
      counts[row.id] !== '' &&
      stock.has(row.id) &&
      Number(counts[row.id]) !== stock.get(row.id).isi,
  );
  const submit = (event) => {
    event.preventDefault();
    if (needsReason && !alasan.trim()) { setReasonError(true); return; }
    setReasonError(false);
    const baris = produk
      .filter((row) => counts[row.id] !== undefined && counts[row.id] !== '')
      .map((row) => ({
        produkId: row.id,
        hitungan: Number(counts[row.id]),
        ...(stock.has(row.id) &&
        Number(counts[row.id]) !== stock.get(row.id).isi
          ? { alasan: alasan.trim() }
          : {}),
      }));
    if (baris.length) save.mutate(baris, { onSuccess: () => { setCounts({}); setAlasan(''); } });
  };
  return (
    <form className="card gudang-count" onSubmit={submit}>
      <div className="card-h"><div><h2>Hitung rak</h2>
      <p className="muted small">
        Kosongkan racikan yang tidak dihitung. Kalau beda dari catatan, isi
        alasannya.
      </p></div></div>
      <CountInputs
        produk={produk}
        stock={stock}
        counts={counts}
        updateCount={updateCount}
        saran={saran}
      />
      <ReasonDialog alasan={alasan} setAlasan={setAlasan} isRequired={needsReason} />
      <div className="gudang-footer"><p className="muted small">“Cukup untuk” = isi gudang ÷ perkiraan per hari.</p>
      <button className="btn primary" disabled={save.isPending} type="submit">
        <Icon name="check" />Simpan hitung rak
      </button></div>
      {reasonError && <p role="alert">Alasan selisih wajib diisi.</p>}
      {save.isError && <p role="alert">Periksa isian.</p>}
      {save.isSuccess && <p role="status">Hitung rak tersimpan. Isian dikosongkan untuk hitungan berikutnya.</p>}
    </form>
  );
}
export function GudangPage() {
  const gudang = useGudang();
  const produk = useProdukGudang();
  const saran = useSaranGudang();
  return (
    <>
      <PageHeader eyebrow="Isi gudang" title={GUDANG_COPY.title}>
      <p className="lead">
        Angka di bawah = hitung rak terakhir + produksi selesai − pesanan
        dikirim. Hitung rak tiap Senin untuk mencocokkan; selisihnya tercatat,
        angka lama tidak hilang.
      </p>
      {gudang.data && <LastCountInfo gudang={gudang.data} />}
      </PageHeader>
      {(gudang.isError || produk.isError) && <p role="alert">Periksa isian.</p>}
      {gudang.data && produk.data && (
        <>
          <StockCountForm produk={produk.data} gudang={gudang.data} saran={saran.data} />
        </>
      )}
      <p className="callout info gudang-kiloan">
        Bubuk kiloan (Detox, Kopi Jamu, Add Ons) tidak dihitung di sini karena
        bisa disimpan sampai ±1 tahun.
      </p>
    </>
  );
}
