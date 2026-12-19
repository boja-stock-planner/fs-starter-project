import { useState } from 'react';
import { ReasonDialog } from '../../shared/ui/ReasonDialog.jsx';
import { toast } from '../../shared/ui/Toaster.jsx';
import { useChangeProduksi } from './produksiApi.js';

export function ProductionEdit({ produksi, onClose }) {
  const [mulai, setMulai] = useState(produksi.mulai);
  const [jumlah, setJumlah] = useState(() => Object.fromEntries(produksi.baris.map((row) => [row.produkId, row.rencana])));
  const [isConfirming, setIsConfirming] = useState(false);
  const save = useChangeProduksi(produksi.id);
  function confirm(alasan) {
    const baris = Object.entries(jumlah).filter(([, rencana]) => Number(rencana) > 0).map(([produkId, rencana]) => ({ produkId, rencana: Number(rencana) }));
    save.mutate({ mulai, baris, alasan }, { onSuccess: () => { toast.success('Perubahan tersimpan.'); onClose(); } });
  }
  return <>
    <label>Mulai produksi<input className="input" type="date" value={mulai} onChange={(event) => setMulai(event.target.value)} /></label>
    {produksi.baris.map((row) => <label key={row.produkId}>Jumlah {row.nama}<input className="input" type="number" min="0" value={jumlah[row.produkId]} onChange={(event) => setJumlah({ ...jumlah, [row.produkId]: event.target.value })} /></label>)}
    {save.isError && <p role="alert">{save.error.response?.data?.error?.message ?? 'Periksa isian.'}</p>}
    <button className="button" onClick={() => setIsConfirming(true)}>Simpan perubahan</button>
    <ReasonDialog open={isConfirming} title="Ubah rencana produksi" description="Alasan wajib diisi." pending={save.isPending} onCancel={() => setIsConfirming(false)} onConfirm={confirm} />
  </>;
}
