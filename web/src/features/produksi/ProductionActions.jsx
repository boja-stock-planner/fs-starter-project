import { useState } from 'react';
import { Drawer } from '../../shared/ui/Drawer.jsx';
import { Icon } from '../../shared/ui/Icon.jsx';
import { ReasonDialog } from '../../shared/ui/ReasonDialog.jsx';
import { toast } from '../../shared/ui/Toaster.jsx';
import { PRODUKSI_COPY } from './produksi.copy.js';
import { formatKonteksProduksi, formatNilaiUnit } from './produksiFormat.js';
import { useProductionAction } from './produksiApi.js';

function getActionError(error) {
  return error?.response?.data?.error?.message ?? 'Periksa isian.';
}

function buildBarisJadi(row, nilaiJadi, alasanBersih) {
  const hasSelisihBaris = nilaiJadi !== row.rencana;
  if (hasSelisihBaris && alasanBersih) {
    return { produkId: row.produkId, jadi: nilaiJadi, alasan: alasanBersih };
  }
  return { produkId: row.produkId, jadi: nilaiJadi };
}

function FinishRowsTable({ baris, jumlah, setJumlah }) {
  return (
    <div className="tbl-wrap">
      <table className="tbl production-finish-table">
        <thead><tr><th>Racikan</th><th className="r">Rencana</th><th className="r">Jadi</th></tr></thead>
        <tbody>
          {baris.map((row) => (
            <tr key={row.produkId}>
              <td><b>{row.nama}</b></td>
              <td className="r num muted">{formatNilaiUnit(row.rencana, row.unit)}</td>
              <td className="r">
                <input
                  aria-label={`Jadi ${row.nama}`}
                  className="input qty num"
                  type="number"
                  min="0"
                  step="1"
                  required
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

function FinishForm({ produksi, pending, error, submit }) {
  const [jumlah, setJumlah] = useState(() =>
    Object.fromEntries(produksi.baris.map((row) => [row.produkId, row.rencana])),
  );
  const [alasan, setAlasan] = useState('');
  const [pesanValidasi, setPesanValidasi] = useState('');
  const hasSelisih = produksi.baris.some((row) => Number(jumlah[row.produkId]) !== row.rencana);

  function handleSubmit(event) {
    event.preventDefault();
    const alasanBersih = alasan.trim();
    if (hasSelisih && !alasanBersih) {
      setPesanValidasi(PRODUKSI_COPY.alasanSelisihJadi);
      return;
    }
    setPesanValidasi('');
    const jadi = produksi.baris.map((row) => buildBarisJadi(row, Number(jumlah[row.produkId]), alasanBersih));
    submit({ jadi });
  }

  const pesanGalat = pesanValidasi || (error ? getActionError(error) : '');

  return (
    <form className="drawer-form production-form" onSubmit={handleSubmit}>
      <p className="muted small">{PRODUKSI_COPY.finishIntro}</p>
      <FinishRowsTable baris={produksi.baris} jumlah={jumlah} setJumlah={setJumlah} />
      <label>
        Alasan kalau ada yang beda dari rencana
        <textarea
          className="input"
          value={alasan}
          placeholder="mis. seal bocor, bahan kurang, atau hasil giling berlebih"
          onChange={(event) => { setAlasan(event.target.value); if (pesanValidasi) setPesanValidasi(''); }}
        />
      </label>
      {pesanGalat && <p className="callout err small" role="alert">{pesanGalat}</p>}
      <div className="drawer-actions">
        <button className="btn primary" disabled={pending} type="submit">
          <Icon name="check" />Simpan, tambahkan ke isi gudang
        </button>
      </div>
    </form>
  );
}

function ProductionNotes({ produksi, pending, error, submit }) {
  const [teks, setTeks] = useState('');
  function handleSubmit(event) {
    event.preventDefault();
    if (!teks.trim()) return;
    submit({ teks: teks.trim() });
  }
  const daftarCatatan = produksi.catatan ?? [];
  return (
    <div className="stack production-notes-wrap">
      <section className="stack production-notes-list">
        <h3>Catatan tercatat</h3>
        {daftarCatatan.length > 0 ? (
          <div className="production-mini-list">
            {daftarCatatan.map((row) => (
              <div className="production-mini-row" key={row.id}>
                <span className="small">{row.teks}</span><span className="xs muted">{row.oleh}</span>
              </div>
            ))}
          </div>
        ) : <p className="muted small">Belum ada catatan.</p>}
      </section>
      <form className="drawer-form production-form" onSubmit={handleSubmit}>
        <label>
          Catatan produksi
          <textarea className="input" value={teks} placeholder="mis. kemasan habis, bahan diganti" onChange={(event) => setTeks(event.target.value)} required />
        </label>
        {error && <p className="callout err small" role="alert">{getActionError(error)}</p>}
        <div className="drawer-actions">
          <button className="btn primary" disabled={pending} type="submit"><Icon name="check" />Simpan catatan</button>
        </div>
      </form>
    </div>
  );
}

function ProductionDrawer({ aksi, produksi, action, submit, onClose }) {
  const isTerbuka = aksi === 'selesai' || aksi === 'catatan';
  const judul = aksi === 'selesai' ? 'Berapa yang jadi?' : 'Catatan produksi';
  return (
    <Drawer open={isTerbuka} title={judul} description={formatKonteksProduksi(produksi)} onClose={onClose}>
      {aksi === 'selesai' && <FinishForm produksi={produksi} pending={action.isPending} error={action.error} submit={submit} />}
      {aksi === 'catatan' && <ProductionNotes produksi={produksi} pending={action.isPending} error={action.error} submit={submit} />}
    </Drawer>
  );
}

export function ProductionActions({ produksi, onEdit }) {
  const [aksi, setAksi] = useState('');
  const action = useProductionAction(produksi.id);
  const konteks = formatKonteksProduksi(produksi);
  const isAktif = produksi.status === 'direncanakan' || produksi.status === 'dibuat';

  function submit(body, jenis = aksi) {
    action.mutate(
      { aksi: jenis, body },
      {
        onSuccess: () => { setAksi(''); toast.success('Perubahan tersimpan.'); },
        onError: (error) => toast.error(getActionError(error)),
      },
    );
  }

  return (
    <div className="production-actions">
      {produksi.status === 'direncanakan' && (
        <>
          <button type="button" className="btn sm" onClick={() => onEdit(produksi)}>Ubah</button>
          <button type="button" className="btn sm primary" disabled={action.isPending} onClick={() => submit({}, 'mulai')}>Mulai dibuat</button>
        </>
      )}
      {produksi.status === 'dibuat' && <button type="button" className="btn sm primary" onClick={() => setAksi('selesai')}>Tandai selesai</button>}
      {isAktif && <button type="button" className="btn sm ghost production-cancel-btn" onClick={() => setAksi('batal')}>Batalkan</button>}
      <button type="button" className="btn sm ghost" onClick={() => setAksi('catatan')}>Catatan</button>
      {action.isError && !aksi && <p className="xs production-inline-alert" role="alert">{getActionError(action.error)}</p>}
      <ProductionDrawer aksi={aksi} produksi={produksi} action={action} submit={submit} onClose={() => setAksi('')} />
      <ReasonDialog open={aksi === 'batal'} title="Batalkan produksi" description={`${konteks} · Alasan wajib diisi.`} pending={action.isPending} onCancel={() => setAksi('')} onConfirm={(alasan) => submit({ alasan })} />
    </div>
  );
}
