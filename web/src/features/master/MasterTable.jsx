import { useState } from 'react';
import { toApiError } from '../../shared/api/apiError.js';
import { Icon } from '../../shared/ui/Icon.jsx';
import { ReasonDialog } from '../../shared/ui/ReasonDialog.jsx';
import { toast } from '../../shared/ui/Toaster.jsx';
import { useMaster, useSaveMaster } from './masterApi.js';
import { MasterRows, MasterForm } from './MasterForm.jsx';
import { QueryState } from './QueryState.jsx';

const PESAN_MASTER_KOSONG = {
  '/pemesan': 'Belum ada pemesan. Klik Tambah untuk mencatat pemesan pertama.',
  '/produk': 'Belum ada produk. Klik Tambah untuk menambahkan produk pertama.',
};

function MasterTableContent({ path, title, rows, columns, onEdit }) {
  if (!rows.length) {
    return (
      <p className="small muted">
        {PESAN_MASTER_KOSONG[path] ?? 'Belum ada daftar tersimpan.'}
      </p>
    );
  }
  return <MasterRows title={title} rows={rows} columns={columns} onEdit={onEdit} />;
}
function createMasterRequest({ path, draft, editing, alasan }) {
  const { id, ...fields } = draft;
  const body = !editing && path === '/produk' ? { id, ...fields } : fields;
  return {
    method: editing ? 'patch' : 'post',
    path: editing ? `${path}/${id}` : path,
    body: editing ? { ...body, alasan } : body,
  };
}
function useMasterDraft(path, columns) {
  const save = useSaveMaster();
  const [draft, setDraft] = useState(null);
  const [reasonOpen, setReasonOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [fields, setFields] = useState({});
  async function submit(alasan) {
    try {
      await save.mutateAsync(createMasterRequest({ path, draft, editing, alasan }));
      setDraft(null);
      setReasonOpen(false);
      setFields({});
      toast.success('Perubahan tersimpan.');
    } catch (error) {
      const problem = toApiError(error);
      setReasonOpen(false);
      setFields(problem.fields || {});
      if (!problem.fields) toast.error(problem.message);
    }
  }
  function editMaster(row) {
    const editableColumns = columns
      .map(([column]) => column)
      .filter((column) => column !== 'jenis' && column !== 'kode');
    if (path === '/pemesan') editableColumns.push('tujuanOngkirId', 'tujuanOngkirNama');
    setEditing(true);
    setDraft(Object.fromEntries(['id', ...editableColumns].map((column) => [column, row[column]])));
  }
  return {
    save,
    draft,
    setDraft,
    reasonOpen,
    setReasonOpen,
    editing,
    setEditing,
    fields,
    submit,
    editMaster,
  };
}
function MasterCardHeader({ title, path, onAdd }) {
  const deskripsi =
    path === '/produk'
      ? 'Harga dipakai otomatis di pesanan baru'
      : 'Daftar pemesan dan tujuan pengiriman';
  return (
    <div className="master-card-header">
      <div>
        <h2>{title}</h2>
        <p className="small muted">{deskripsi}</p>
      </div>
      <button className="button" type="button" onClick={onAdd}>
        <Icon name="plus" />Tambah
      </button>
    </div>
  );
}
export function MasterTable({ title, path, columns, initial }) {
  const query = useMaster(path);
  const {
    save,
    draft,
    setDraft,
    reasonOpen,
    setReasonOpen,
    editing,
    setEditing,
    fields,
    submit,
    editMaster,
  } = useMasterDraft(path, columns);
  return (
    <section className="card">
      <MasterCardHeader
        title={title}
        path={path}
        onAdd={() => {
          setEditing(false);
          setDraft(initial);
        }}
      />
      <QueryState query={query}>
        {(rows) => (
          <MasterTableContent
            path={path}
            title={title}
            rows={rows}
            columns={columns}
            onEdit={editMaster}
          />
        )}
      </QueryState>
      {draft && (
        <MasterForm
          path={path}
          columns={columns}
          draft={draft}
          setDraft={setDraft}
          editing={editing}
          fields={fields}
          pending={save.isPending}
          onSave={() => (editing ? setReasonOpen(true) : submit())}
        />
      )}
      {path === '/produk' && <p className="xs muted master-table-note">Ubah harga tidak mengubah nota lama; nota menyimpan harga saat dicatat.</p>}
      <ReasonDialog
        open={reasonOpen}
        title="Simpan perubahan"
        description="Alasan wajib diisi supaya perubahan bisa ditelusuri."
        onConfirm={submit}
        onCancel={() => setReasonOpen(false)}
        pending={save.isPending}
      />
    </section>
  );
}
