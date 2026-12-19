import { useState } from 'react';
import { Drawer } from '../../shared/ui/Drawer.jsx';
import { ReasonDialog } from '../../shared/ui/ReasonDialog.jsx';
import { toast } from '../../shared/ui/Toaster.jsx';
import { useProductionAction } from './produksiApi.js';

function FinishForm({ produksi, pending, error, submit }) {
  const [jumlah, setJumlah] = useState(() => Object.fromEntries(produksi.baris.map((row) => [row.produkId, row.rencana])));
  const [alasan, setAlasan] = useState('');
  function onSubmit(event) {
    event.preventDefault();
    const jadi = produksi.baris.map((row) => ({ produkId: row.produkId, jadi: Number(jumlah[row.produkId]), ...(Number(jumlah[row.produkId]) < row.rencana && alasan.trim() ? { alasan: alasan.trim() } : {}) }));
    submit({ jadi });
  }
  return <form onSubmit={onSubmit}><p>Isi jumlah sachet yang benar-benar jadi dan layak kirim. Angka ini langsung masuk ke isi gudang.</p>
    {produksi.baris.map((row) => <label key={row.produkId}>Jadi {row.nama}<input className="input" type="number" min="0" step="1" required value={jumlah[row.produkId]} onChange={(event) => setJumlah({ ...jumlah, [row.produkId]: event.target.value })} /></label>)}
    <label>Alasan kalau ada yang beda dari rencana<textarea className="input" value={alasan} onChange={(event) => setAlasan(event.target.value)} /></label>
    {error && <p role="alert">{getActionError(error)}</p>}
    <button className="button-primary" disabled={pending} type="submit">Simpan, tambahkan ke isi gudang</button>
  </form>;
}
function ProductionNotes({ produksi, pending, error, submit }) {
  const [teks, setTeks] = useState('');
  function onSubmit(event) { event.preventDefault(); submit({ teks }); }
  return <><h3>Catatan produksi</h3>{(produksi.catatan ?? []).map((row) => <p key={row.id}>{row.teks} · {row.oleh}</p>)}
    <form onSubmit={onSubmit}><label>Catatan produksi<textarea className="input" value={teks} onChange={(event) => setTeks(event.target.value)} required /></label>{error && <p role="alert">{getActionError(error)}</p>}<button className="button-primary" disabled={pending} type="submit">Simpan catatan</button></form>
  </>;
}
function getActionError(error) { return error.response?.data?.error?.message ?? 'Periksa isian.'; }
function ProductionDrawer({ aksi, produksi, action, submit, onClose }) {
  return <Drawer open={aksi === 'selesai' || aksi === 'catatan'} title={aksi === 'selesai' ? 'Berapa yang jadi?' : 'Catatan produksi'} onClose={onClose}>
    {aksi === 'selesai' && <FinishForm produksi={produksi} pending={action.isPending} error={action.error} submit={submit} />}
    {aksi === 'catatan' && <ProductionNotes produksi={produksi} pending={action.isPending} error={action.error} submit={submit} />}
  </Drawer>;
}
export function ProductionActions({ produksi, onEdit }) {
  const [aksi, setAksi] = useState('');
  const action = useProductionAction(produksi.id);
  function submit(body, jenis = aksi) {
    action.mutate({ aksi: jenis, body }, { onSuccess: () => { setAksi(''); toast.success('Perubahan tersimpan.'); }, onError: (error) => toast.error(getActionError(error)) });
  }
  return <>
    {produksi.status === 'direncanakan' && <><button className="button" onClick={() => onEdit(produksi)}>Ubah</button><button className="button-primary" disabled={action.isPending} onClick={() => submit({}, 'mulai')}>Mulai dibuat</button></>}
    {produksi.status === 'dibuat' && <button className="button-primary" onClick={() => setAksi('selesai')}>Tandai selesai</button>}
    {['direncanakan', 'dibuat'].includes(produksi.status) && <button className="button" onClick={() => setAksi('batal')}>Batalkan</button>}
    <button className="button" onClick={() => setAksi('catatan')}>Catatan</button>
    {action.isError && <p role="alert">{getActionError(action.error)}</p>}
    <ProductionDrawer aksi={aksi} produksi={produksi} action={action} submit={submit} onClose={() => setAksi('')} />
    <ReasonDialog open={aksi === 'batal'} title="Batalkan produksi" description="Alasan wajib diisi." pending={action.isPending} onCancel={() => setAksi('')} onConfirm={(alasan) => submit({ alasan })} />
  </>;
}
