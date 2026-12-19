import { useState } from 'react';
import { toast } from '../../shared/ui/Toaster.jsx';
import { useSaveProduksi } from './hitungApi.js';

function getSaveError(error) {
  return error.response?.data?.error?.message ?? 'Periksa isian.';
}
export function SavePlanButton({ body, jadwal, isFetching }) {
  const [kunci] = useState(() => crypto.randomUUID());
  const save = useSaveProduksi();
  const baris = [
    ...body.sachet.map((row) => ({ produkId: row.produkId, rencana: row.qty })),
    ...body.kiloan.map((row) => ({ produkId: row.produkId, rencana: row.kg })),
  ];
  const hasFraction = baris.some((row) => !Number.isInteger(row.rencana));
  function submit() {
    save.mutate({ kunci, produksi: { mulai: body.mulai ?? jadwal.mulai, baris } }, { onSuccess: () => toast.success('Rencana produksi tersimpan.') });
  }
  return <>
    <button className="button-primary" type="button" disabled={save.isPending || save.isSuccess || isFetching || hasFraction} onClick={submit}>Simpan rencana</button>
    {hasFraction && <p>Jumlah kiloan untuk rencana harus berupa bilangan bulat.</p>}
    {save.isError && <p role="alert">{getSaveError(save.error)}</p>}
  </>;
}
