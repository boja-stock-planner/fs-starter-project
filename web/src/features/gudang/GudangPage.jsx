import { useState } from 'react';
import { GUDANG_COPY } from './gudang.copy.js';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { useGudang, useProdukGudang, useSaveCount } from './gudangApi.js';

function LastCountInfo({ gudang }) {
  return (
    <p>
      {gudang.sudahPernahDihitung
        ? `${GUDANG_COPY.last}: ${new Date(gudang.hitungTerakhir).toLocaleString('id-ID')}`
        : GUDANG_COPY.empty}
    </p>
  );
}
function ReasonDialog({ alasan, setAlasan }) {
  return (
    <label>
      Alasan selisih <span>(wajib kalau hasil hitung beda dari catatan)</span>
      <input
        value={alasan}
        onChange={(event) => setAlasan(event.target.value)}
        placeholder="mis. 2 dus dibawa ke kafe"
      />
    </label>
  );
}
function CountInputs({ produk, stock, counts, updateCount }) {
  return (
    <div className="tbl-wrap">
      <table className="tbl">
        <thead>
          <tr>
            <th>Racikan</th>
            <th>Menurut catatan</th>
            <th>Hasil hitung rak</th>
            <th>Cukup untuk</th>
          </tr>
        </thead>
        <tbody>
          {produk.map((row) => (
            <tr key={row.id}>
              <td>{row.nama}</td>
              <td>{stock.get(row.id)?.isi ?? '–'}</td>
              <td>
                <input
                  className="input"
                  aria-label={row.nama}
                  type="number"
                  min="0"
                  step="1"
                  value={counts[row.id] ?? ''}
                  onChange={(event) => updateCount(row.id, event.target.value)}
                />
              </td>
              <td>
                {stock.get(row.id)?.cukupHari == null
                  ? '–'
                  : `±${Math.floor(stock.get(row.id).cukupHari)} hari`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function StockCountForm({ produk, gudang }) {
  const updateCount = (id, value) =>
    setCounts((previous) => ({ ...previous, [id]: value }));
  const [counts, setCounts] = useState({});
  const [alasan, setAlasan] = useState('');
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
    const baris = produk
      .filter((row) => counts[row.id] !== undefined && counts[row.id] !== '')
      .map((row) => ({
        produkId: row.id,
        hitungan: Number(counts[row.id]),
        ...(stock.has(row.id) &&
        Number(counts[row.id]) !== stock.get(row.id).isi
          ? { alasan }
          : {}),
      }));
    if (baris.length) save.mutate(baris);
  };
  return (
    <form className="card" onSubmit={submit}>
      <h2>Hitung rak</h2>
      <p>
        Kosongkan racikan yang tidak dihitung. Kalau beda dari catatan, isi
        alasannya.
      </p>
      <CountInputs
        produk={produk}
        stock={stock}
        counts={counts}
        updateCount={updateCount}
      />
      {needsReason && <ReasonDialog alasan={alasan} setAlasan={setAlasan} />}
      <button disabled={save.isPending} type="submit">
        Simpan hitung rak
      </button>
      {save.isError && <p role="alert">Periksa isian.</p>}
      {save.isSuccess && <p role="status">Hitung rak terakhir</p>}
    </form>
  );
}
export function GudangPage() {
  const gudang = useGudang();
  const produk = useProdukGudang();
  return (
    <>
      <PageHeader eyebrow="Isi gudang" title={GUDANG_COPY.title} />
      <p>
        Angka di bawah = hitung rak terakhir + produksi selesai − pesanan
        dikirim. Hitung rak tiap Senin untuk mencocokkan; selisihnya tercatat,
        angka lama tidak hilang.
      </p>
      {(gudang.isError || produk.isError) && <p role="alert">Periksa isian.</p>}
      {gudang.data && produk.data && (
        <>
          <LastCountInfo gudang={gudang.data} />
          <StockCountForm produk={produk.data} gudang={gudang.data} />
        </>
      )}
      <p>
        Bubuk kiloan (Detox, Kopi Jamu, Add Ons) tidak dihitung di sini karena
        bisa disimpan sampai ±1 tahun.
      </p>
    </>
  );
}
