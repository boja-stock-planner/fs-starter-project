import { useState } from 'react';
import { ReasonDialog } from '../../shared/ui/ReasonDialog.jsx';
import { toast } from '../../shared/ui/Toaster.jsx';
import { useChangePesanan } from './pesananApi.js';

function createBody(aksi, jumlah, alasan) {
  if (aksi === 'batal') return { alasan };
  const baris = Object.entries(jumlah).filter(([, qty]) => Number(qty) > 0).map(([produkId, qty]) => ({ produkId, qty: Number(qty) }));
  return { baris, alasan };
}
function getChangeError(error) {
  return error.response?.data?.error?.message ?? 'Periksa isian.';
}
export function OrderActions({ pesanan }) {
  const [aksi, setAksi] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [jumlah, setJumlah] = useState(() => Object.fromEntries(pesanan.baris.map((row) => [row.produkId, row.qty])));
  const change = useChangePesanan(pesanan.id);
  if (pesanan.statusKirim !== 'baru') return null;
  function confirm(alasan) {
    const body = createBody(aksi, jumlah, alasan);
    change.mutate({ aksi, body }, { onSuccess: () => { setAksi(''); setIsEditing(false); toast.success('Perubahan tersimpan.'); } });
  }
  return <>
    <div className="drawer-actions">
      <button className="button" onClick={() => setIsEditing(!isEditing)}>Koreksi</button>
      <button className="button" onClick={() => setAksi('batal')}>Batalkan nota</button>
    </div>
    {isEditing && <div className="drawer-form">{pesanan.baris.map((row) => <label key={row.produkId}>Jumlah {row.nama}<input className="input" type="number" min="0" value={jumlah[row.produkId]} onChange={(event) => setJumlah({ ...jumlah, [row.produkId]: event.target.value })} /></label>)}<div className="drawer-actions"><button className="button-primary" onClick={() => setAksi('koreksi')}>Simpan koreksi</button></div></div>}
    {change.isError && <p role="alert">{getChangeError(change.error)}</p>}
    <ReasonDialog open={Boolean(aksi)} title={aksi === 'batal' ? 'Batalkan nota' : 'Koreksi pesanan'} description={`Nota No. ${pesanan.no} · Alasan wajib diisi.`} pending={change.isPending} onCancel={() => setAksi('')} onConfirm={confirm} />
  </>;
}
