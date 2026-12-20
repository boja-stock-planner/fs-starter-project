import { useRef, useState } from 'react';
import { Icon } from '../../shared/ui/Icon.jsx';
import { toast } from '../../shared/ui/Toaster.jsx';
import { useSaveProduksi } from './hitungApi.js';

function getSaveError(error) {
  return error.response?.data?.error?.message ?? 'Periksa isian.';
}
function buildPlanRows(body) {
  return [
    ...body.sachet.map((row) => ({ produkId: row.produkId, rencana: row.qty })),
    ...body.kiloan.map((row) => ({ produkId: row.produkId, rencana: row.kg })),
  ];
}
function isBlockedBySave(save, isFetching, disabled) {
  return Boolean(disabled || save.isPending || save.isSuccess || isFetching);
}
function isPlanInvalid(baris, mulai) {
  if (!baris.length || !mulai) return true;
  return baris.some((row) => !Number.isInteger(row.rencana));
}
export function SavePlanButton(props) {
  const { body, jadwal, isFetching, disabled, idempotencyKey, onSaved } = props;
  const [localKey] = useState(() => crypto.randomUUID());
  const inFlightRef = useRef(false);
  const save = useSaveProduksi();
  const baris = buildPlanRows(body);
  const mulai = body.mulai ?? jadwal?.mulai;
  const hasFraction = baris.some((row) => !Number.isInteger(row.rencana));
  const isDisabled = isBlockedBySave(save, isFetching, disabled) || isPlanInvalid(baris, mulai);
  function submit() {
    if (inFlightRef.current || isDisabled) return;
    inFlightRef.current = true;
    save.mutate({ kunci: idempotencyKey ?? localKey, produksi: { mulai, baris } }, {
      onSuccess: (produksi) => { toast.success('Rencana produksi tersimpan.'); onSaved?.(produksi); },
      onError: () => { inFlightRef.current = false; },
    });
  }
  return <>
    <button className={props.className ?? 'btn'} type="button" disabled={isDisabled} onClick={submit}><Icon name="cal" />Simpan rencana</button>
    {hasFraction && <p>Jumlah kiloan untuk rencana harus berupa bilangan bulat.</p>}
    {save.isError && <p role="alert">{getSaveError(save.error)}</p>}
  </>;
}
