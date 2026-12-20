import { useEffect, useState } from 'react';
import { formatTanggalSingkat } from '../../shared/format.js';
import { toApiError } from '../../shared/api/apiError.js';
import { InlineError } from '../../shared/ui/InlineError.jsx';
import { NumberField } from '../../shared/ui/NumberField.jsx';
import { ReasonDialog } from '../../shared/ui/ReasonDialog.jsx';
import { Skeleton } from '../../shared/ui/Skeleton.jsx';
import { toast } from '../../shared/ui/Toaster.jsx';
import { OngkirLocationSearch } from '../../shared/ongkir/OngkirLocationSearch.jsx';
import { ANGKA_DASAR_FIELDS } from './angkaDasarFields.js';
import { usePengaturan, useUpdatePengaturan } from './pengaturanApi.js';

const DRAFT_KEY = 'boja-pengaturan-draft';
const TUESDAY = 2;
const WEDNESDAY = 3;
const THURSDAY = 4;
const FRIDAY = 5;
const SATURDAY = 6;
const WEEKDAYS = [
  [1, 'Sen'],
  [TUESDAY, 'Sel'],
  [WEDNESDAY, 'Rab'],
  [THURSDAY, 'Kam'],
  [FRIDAY, 'Jum'],
  [SATURDAY, 'Sab'],
  [0, 'Min'],
];

function readDraft(pengaturan) {
  try {
    return { ...pengaturan, ...JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}') };
  } catch {
    return pengaturan;
  }
}

function saveDraft(changes) {
  try {
    if (Object.keys(changes).length) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(changes));
    else sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    /* Editing still works when browser storage is unavailable. */
  }
}

function findChanges(pengaturan, draft) {
  return Object.fromEntries(
    Object.entries(draft).filter(
      ([key, value]) => JSON.stringify(value) !== JSON.stringify(pengaturan[key]),
    ),
  );
}

function AngkaDasarForm({ pengaturan }) {
  const [draft, setDraft] = useState(() => readDraft(pengaturan));
  const [fields, setFields] = useState({});
  const [dialogOpen, setDialogOpen] = useState(false);
  const update = useUpdatePengaturan();
  const changes = findChanges(pengaturan, draft);
  useEffect(() => {
    saveDraft(changes);
  }, [draft, pengaturan]);

  function changeField(key, value) {
    setDraft((current) => ({ ...current, [key]: value }));
    setFields((current) => ({ ...current, [key]: undefined }));
  }

  function toggleWeekday(day) {
    changeField('hariKerja', toggleDay(draft.hariKerja, day));
  }

  async function confirmChanges(alasan) {
    try {
      const saved = await update.mutateAsync({ nilai: changes, alasan });
      setDraft(saved);
      setFields({});
      setDialogOpen(false);
      saveDraft({});
      toast.success('Perubahan tersimpan.');
    } catch (error) {
      const problem = toApiError(error);
      setFields(problem.fields || {});
      setDialogOpen(false);
      if (!problem.fields) toast.error(problem.message);
    }
  }

  return (
    <section className="card">
      <p className="settings-intro">
        Ubah angka di sini dan semua halaman ikut berubah. Tanda{' '}
        <span className="flag">contoh</span> = belum dicek ke rumah produksi.
      </p>
      <AngkaDasarFields draft={draft} fields={fields} changeField={changeField} toggleWeekday={toggleWeekday} />
      <button
        className="button-primary settings-save"
        type="button"
        disabled={!Object.keys(changes).length || update.isPending}
        onClick={() => setDialogOpen(true)}
      >
        Simpan perubahan
      </button>
      <ReasonDialog
        open={dialogOpen}
        title="Simpan perubahan"
        description="Alasan wajib diisi supaya perubahan bisa ditelusuri."
        onConfirm={confirmChanges}
        onCancel={() => setDialogOpen(false)}
        pending={update.isPending}
      />
    </section>
  );
}

export function AngkaDasarTab() {
  const { data: pengaturan, error, isPending, refetch } = usePengaturan();
  if (isPending) return <Skeleton />;
  if (error) return <InlineError message={toApiError(error).message} onRetry={refetch} />;
  return <AngkaDasarForm pengaturan={pengaturan} />;
}

function HariKerjaField({ draft, fields, toggleWeekday }) {
  const libur =
    draft.libur.map((date) => formatTanggalSingkat(date)).join(', ') || '—';
  return (
        <div className="set-item">
          <span className="field-label">Hari kerja produksi</span>
          <div className="weekday-choice">
            {WEEKDAYS.map(([day, label]) => (
              <button
                key={day}
                type="button"
                aria-pressed={draft.hariKerja.includes(day)}
                onClick={() => toggleWeekday(day)}
              >
                {label}
              </button>
            ))}
          </div>
          {fields.hariKerja && <p className="field-error">{fields.hariKerja}</p>}
          <p className="field-hint">Libur: {libur}</p>
        </div>
  );
}

function AngkaDasarFields({ draft, fields, changeField, toggleWeekday }) {
  const [namaAsal, setNamaAsal] = useState('');
  return (
      <div className="settings-grid">
        {ANGKA_DASAR_FIELDS.map(({ key, ...field }) => (
          <NumberField
            key={key}
            {...field}
            value={draft[key]}
            error={fields[key]}
            onChange={(value) => changeField(key, value)}
          />
        ))}
        <HariKerjaField draft={draft} fields={fields} toggleWeekday={toggleWeekday} />
        <div className="set-item pengaturan-ongkir-field"><label>ID asal ongkir<input className="input" value={draft.asalOngkirId ?? ''} onChange={(event) => { setNamaAsal(''); changeField('asalOngkirId', event.target.value || null); }} /></label><OngkirLocationSearch jenis="asal" nama={namaAsal} onChange={(tujuan) => { setNamaAsal(tujuan?.nama ?? ''); changeField('asalOngkirId', tujuan?.id ?? null); }} /></div>
      </div>
  );
}

function toggleDay(days, day) {
  return days.includes(day) ? days.filter((entry) => entry !== day) : [...days, day];
}
