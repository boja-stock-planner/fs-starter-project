import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Drawer } from '../shared/ui/Drawer.jsx';
import { Icon } from '../shared/ui/Icon.jsx';
import { PlanRowsEditor } from '../features/hitung/PlanRowsEditor.jsx';
import { SavePlanButton } from '../features/hitung/SavePlanButton.jsx';
import { useHitung, useHitungSources } from '../features/hitung/hitungApi.js';

const STORAGE_PREFIX = 'boja-ai-produksi-key:';
const MAX_DECIMALS = 2;
const IMPACT_NOTE = 'Membuat rencana produksi; stok gudang baru bertambah setelah produksi ditandai selesai.';
const numberFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: MAX_DECIMALS });

function buildInitialDraft(proposal) {
  if (proposal.unit === 'kg') return { mulai: '', sachet: [], kiloan: [{ produkId: proposal.produkId, ['kg']: proposal.jumlah }] };
  return { mulai: '', sachet: [{ produkId: proposal.produkId, qty: proposal.jumlah }], kiloan: [] };
}
function buildHitungBody(draft) {
  return {
    ...(draft.mulai ? { mulai: draft.mulai } : {}),
    sachet: draft.sachet.filter((row) => Number(row.qty) > 0).map((row) => ({ produkId: row.produkId, qty: Number(row.qty) })),
    kiloan: draft.kiloan.filter((row) => Number(row.kg) > 0).map((row) => ({ produkId: row.produkId, ['kg']: Number(row.kg) })),
  };
}
function buildStorageKey(proposal) {
  return `${STORAGE_PREFIX}${proposal.draftKey ?? `${proposal.produkId}:${proposal.jumlah}:${proposal.unit}`}`;
}
function getHitungError(error) {
  return error?.response?.data?.error?.message ?? 'Hitungan produksi gagal dimuat.';
}
function readStoredKey(storageKey) {
  try { return JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch { return null; }
}
function updateStorage(action) {
  try { action(); } catch { /* Ignore unavailable storage. */ }
}
function resolvePayloadKey(attemptRef, storageKey, signature) {
  if (!signature) return '';
  if (attemptRef.current.signature === signature) return attemptRef.current.kunci;
  const stored = readStoredKey(storageKey);
  if (stored?.signature === signature && stored.kunci) {
    attemptRef.current = stored;
    return stored.kunci;
  }
  const fresh = { signature, kunci: crypto.randomUUID() };
  attemptRef.current = fresh;
  updateStorage(() => localStorage.setItem(storageKey, JSON.stringify(fresh)));
  return fresh.kunci;
}
function collectCachedProducts(queryClient) {
  const sources = queryClient.getQueryData(['hitung-sumber'])?.produk ?? [];
  const saran = queryClient.getQueryData(['saran-produksi'])?.data?.produk ?? [];
  const master = queryClient.getQueryData(['master', '/produk']) ?? [];
  const entries = [...sources, ...master, ...saran.map((row) => ({ id: row.produkId, nama: row.nama, jenis: 'sachet' }))];
  return new Map(entries.filter((row) => row?.id).map((row) => [row.id, row]));
}
function buildFallbackProducts(draft, productMap) {
  const merged = new Map(productMap);
  for (const row of draft.sachet) if (!merged.has(row.produkId)) merged.set(row.produkId, { id: row.produkId, nama: row.produkId, jenis: 'sachet' });
  for (const row of draft.kiloan) if (!merged.has(row.produkId)) merged.set(row.produkId, { id: row.produkId, nama: row.produkId, jenis: 'kiloan' });
  return [...merged.values()];
}
function buildPayloadSignature(body, jadwal) {
  const mulai = body.mulai || jadwal?.mulai || '';
  const baris = [...body.sachet.map((row) => ({ produkId: row.produkId, rencana: row.qty })), ...body.kiloan.map((row) => ({ produkId: row.produkId, rencana: row.kg }))];
  return mulai && baris.length ? JSON.stringify({ mulai, baris }) : '';
}
function invalidateOwnerCaches(queryClient) {
  return Promise.all(['produksi', 'kalender-produksi', 'kalender', 'saran-produksi'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
}
function DraftSummary({ draft, productMap }) {
  const rows = [
    ...draft.sachet.map((row) => ({ key: `s-${row.produkId}`, nama: productMap.get(row.produkId)?.nama ?? row.produkId, jumlah: `${numberFormat.format(Number(row.qty) || 0)} sachet` })),
    ...draft.kiloan.map((row) => ({ key: `k-${row.produkId}`, nama: productMap.get(row.produkId)?.nama ?? row.produkId, jumlah: `${numberFormat.format(Number(row.kg) || 0)} kg` })),
  ];
  return <div className="stack"><h3>Ringkasan rencana</h3>{rows.map((row) => <p key={row.key}><b>{row.nama}</b> · <span className="num">{row.jumlah}</span></p>)}</div>;
}
function MaterialsPreview({ hitung }) {
  const giling = hitung.giling ?? [];
  const luar = hitung.luar ?? [];
  const kemasan = hitung.kemasan ?? [];
  return <>
    {giling.length > 0 && <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Bahan giling"><table className="tbl"><thead><tr><th>Bahan giling</th><th className="r">Mentah</th><th className="r">Bubuk</th></tr></thead><tbody>
      {giling.map((row) => <tr key={row.nama}><td>{row.nama}</td><td className="r num">{numberFormat.format(row.mentahKg)} kg</td><td className="r num">{numberFormat.format(row.bubukKg)} kg</td></tr>)}
    </tbody></table></div>}
    {luar.length > 0 && <p className="small muted">Bahan tambahan: {luar.map((row) => `${row.nama} ${numberFormat.format(row.kg)} kg`).join(', ')}</p>}
    {kemasan.length > 0 && <p className="small muted">Kemasan: {kemasan.map((row) => `${row.nama} ${numberFormat.format(row.jumlah)} pcs`).join(', ')}</p>}
    {(hitung.peringatan ?? []).map((pesan) => <p className="callout gold small" key={pesan}>{pesan}</p>)}
  </>;
}
function SchedulePreview({ hitung, mulai }) {
  const { jadwal } = hitung;
  return (
    <div className="stack">
      <div className="row"><span>Mulai: <b>{mulai || jadwal.mulai}</b></span><span>Selesai: <b>{jadwal.selesai ?? 'Belum tersedia'}</b></span></div>
      {jadwal.hariGiling != null && <p className="small muted">Giling {jadwal.hariGiling} hari · Kemas {jadwal.hariKemas ?? 0} hari</p>}
      <MaterialsPreview hitung={hitung} />
    </div>
  );
}
function PreviewSection({ hitung, mulai, isStale }) {
  if (isStale) return <p className="callout warn small">Draft diubah. Tekan Hitung ulang sebelum menyimpan rencana.</p>;
  if (hitung.isFetching) return <p role="status">Menghitung bahan dan jadwal resmi…</p>;
  if (hitung.isError) return <p role="alert">{getHitungError(hitung.error)}</p>;
  if (!hitung.data?.jadwal) return null;
  return <SchedulePreview hitung={hitung.data} mulai={mulai} />;
}
function EditPlanSection({ draft, onChange, fallbackProducts, defaultMulai, onReset }) {
  const sources = useHitungSources();
  const products = sources.data?.produk?.length ? sources.data.produk : fallbackProducts;
  return (
    <div className="drawer-form">
      <label>Tanggal mulai<input className="input" type="date" value={draft.mulai || defaultMulai || ''} onChange={(event) => onChange({ ...draft, mulai: event.target.value })} /></label>
      <PlanRowsEditor products={products} sachet={draft.sachet} setSachet={(sachet) => onChange({ ...draft, sachet })} kiloan={draft.kiloan} setKiloan={(kiloan) => onChange({ ...draft, kiloan })} reset={onReset} />
    </div>
  );
}
function SavedConfirmation({ savedPlan, onClose }) {
  return (
    <section className="card stack">
      <div className="callout ok"><p className="muted xs">Rencana produksi tersimpan</p><b>{savedPlan.kode}</b></div>
      <p className="small muted">{IMPACT_NOTE}</p>
      <div className="drawer-actions">
        <Link className="btn primary" to="/produksi" onClick={onClose}><Icon name="cal" />Lihat di Produksi</Link>
        <button type="button" className="btn" onClick={onClose}>Selesai</button>
      </div>
    </section>
  );
}
function isReadyToConfirm({ isEditing, isStale, hitung, previewBody }) {
  const hasRows = previewBody.sachet.length > 0 || previewBody.kiloan.length > 0;
  return !isEditing && !isStale && !hitung.isFetching && !hitung.isError && Boolean(hitung.data?.jadwal) && hasRows;
}
function useReviewState(proposal) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(() => buildInitialDraft(proposal));
  const [previewBody, setPreviewBody] = useState(() => buildHitungBody(buildInitialDraft(proposal)));
  const [isEditing, setIsEditing] = useState(false);
  const [isStale, setIsStale] = useState(false);
  const [savedPlan, setSavedPlan] = useState(null);
  const attemptRef = useRef({ signature: '', kunci: '' });
  const hitung = useHitung(previewBody);
  const nextBody = buildHitungBody(draft);
  const hasDraftRows = nextBody.sachet.length > 0 || nextBody.kiloan.length > 0;
  function recalculate() {
    if (!hasDraftRows) return;
    const isSame = JSON.stringify(nextBody) === JSON.stringify(previewBody);
    queryClient.removeQueries({ queryKey: ['hitung-produksi', nextBody] });
    setPreviewBody(nextBody);
    setIsEditing(false);
    setIsStale(false);
    if (isSame) hitung.refetch();
  }
  return { queryClient, draft, setDraft, previewBody, isEditing, setIsEditing, isStale, setIsStale, savedPlan, setSavedPlan, attemptRef, hitung, hasDraftRows, recalculate };
}
function ReviewActions({ state, idempotencyKey, canConfirm, onClose, onSaved }) {
  const { isEditing, setIsEditing, isStale, setIsStale, hitung, hasDraftRows, recalculate, previewBody } = state;
  const needsRecalculate = isEditing || isStale || hitung.isError;
  return (
    <div className="drawer-actions">
      {needsRecalculate && <button type="button" className="btn primary" disabled={!hasDraftRows} onClick={recalculate}>Hitung ulang</button>}
      <button type="button" className="btn" aria-pressed={isEditing} onClick={() => { setIsEditing((previous) => !previous); setIsStale(true); }}>Ubah</button>
      <button type="button" className="btn ghost" onClick={onClose}>Batal</button>
      <SavePlanButton key={idempotencyKey || 'pending'} className="btn primary" body={previewBody} jadwal={hitung.data?.jadwal} isFetching={hitung.isFetching} disabled={!canConfirm} idempotencyKey={idempotencyKey} onSaved={onSaved} />
    </div>
  );
}
function ReviewCard({ proposal, state, onClose, onSaved }) {
  const { queryClient, draft, setDraft, previewBody, isEditing, isStale, setIsStale, setSavedPlan, attemptRef, hitung } = state;
  const productMap = collectCachedProducts(queryClient);
  const storageKey = buildStorageKey(proposal);
  const idempotencyKey = resolvePayloadKey(attemptRef, storageKey, buildPayloadSignature(previewBody, hitung.data?.jadwal));
  const canConfirm = isReadyToConfirm({ isEditing, isStale, hitung, previewBody });
  function updateDraft(nextDraft) { setDraft(nextDraft); setIsStale(true); }
  function handleSaved(produksi) {
    updateStorage(() => localStorage.removeItem(storageKey));
    setSavedPlan(produksi);
    invalidateOwnerCaches(queryClient);
    onSaved?.(produksi);
  }
  return (
    <section className="card stack">
      <DraftSummary draft={draft} productMap={productMap} />
      {isEditing && <EditPlanSection draft={draft} onChange={updateDraft} fallbackProducts={buildFallbackProducts(draft, productMap)} defaultMulai={hitung.data?.jadwal?.mulai} onReset={() => updateDraft(buildInitialDraft(proposal))} />}
      <PreviewSection hitung={hitung} mulai={previewBody.mulai} isStale={isStale} />
      <p className="callout warn small">{IMPACT_NOTE}</p>
      <ReviewActions state={state} idempotencyKey={idempotencyKey} canConfirm={canConfirm} onClose={onClose} onSaved={handleSaved} />
    </section>
  );
}
export function AiProductionReview({ proposal, onClose, onSaved }) {
  const state = useReviewState(proposal);
  return <Drawer open={Boolean(proposal)} title="Tinjau rencana produksi" description="Usulan dari Tanya AI · Periksa sebelum menyimpan" onClose={onClose}>
    {state.savedPlan ? <SavedConfirmation savedPlan={state.savedPlan} onClose={onClose} /> : <ReviewCard proposal={proposal} state={state} onClose={onClose} onSaved={onSaved} />}
  </Drawer>;
}
