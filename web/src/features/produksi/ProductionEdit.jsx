import { useState } from 'react';
import { Icon } from '../../shared/ui/Icon.jsx';
import { ReasonDialog } from '../../shared/ui/ReasonDialog.jsx';
import { toast } from '../../shared/ui/Toaster.jsx';
import { formatKonteksProduksi } from './produksiFormat.js';
import { useChangeProduksi } from './produksiApi.js';

function EditRowsTable({ baris, jumlah, setJumlah }) {
  return (
    <div className="tbl-wrap">
      <table className="tbl production-finish-table">
        <thead><tr><th>Racikan</th><th className="r">Rencana</th></tr></thead>
        <tbody>
          {baris.map((row) => (
            <tr key={row.produkId}>
              <td><b>{row.nama}</b>{row.unit?.trim() ? <span className="xs muted"> ({row.unit.trim()})</span> : null}</td>
              <td className="r">
                <input
                  aria-label={`Jumlah ${row.nama}`}
                  className="input qty num"
                  type="number"
                  min="0"
                  step="1"
                  value={jumlah[row.produkId]}
                  onChange={(event) => setJumlah({ ...jumlah, [row.produkId]: event.target.value })}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProductionEdit({ produksi, onClose }) {
  const [mulai, setMulai] = useState(produksi.mulai);
  const [jumlah, setJumlah] = useState(() =>
    Object.fromEntries(produksi.baris.map((row) => [row.produkId, row.rencana])),
  );
  const [isConfirming, setIsConfirming] = useState(false);
  const save = useChangeProduksi(produksi.id);

  function confirm(alasan) {
    const baris = Object.entries(jumlah)
      .filter(([, rencana]) => Number(rencana) > 0)
      .map(([produkId, rencana]) => ({ produkId, rencana: Number(rencana) }));
    save.mutate(
      { mulai, baris, alasan },
      { onSuccess: () => { toast.success('Perubahan tersimpan.'); onClose(); } },
    );
  }

  return (
    <div className="drawer-form production-form">
      <label>
        Mulai produksi
        <input className="input" type="date" value={mulai} onChange={(event) => setMulai(event.target.value)} />
      </label>
      <EditRowsTable baris={produksi.baris} jumlah={jumlah} setJumlah={setJumlah} />
      {save.isError && (
        <p className="callout err small" role="alert">
          {save.error.response?.data?.error?.message ?? 'Periksa isian.'}
        </p>
      )}
      <div className="drawer-actions">
        <button type="button" className="btn primary" onClick={() => setIsConfirming(true)}>
          <Icon name="check" />Simpan perubahan
        </button>
      </div>
      <ReasonDialog
        open={isConfirming}
        title="Ubah rencana produksi"
        description={`${formatKonteksProduksi(produksi)} · Alasan wajib diisi.`}
        pending={save.isPending}
        onCancel={() => setIsConfirming(false)}
        onConfirm={confirm}
      />
    </div>
  );
}
