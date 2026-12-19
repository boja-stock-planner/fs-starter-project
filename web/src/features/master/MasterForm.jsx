import { OngkirLocationSearch } from '../../shared/ongkir/OngkirLocationSearch.jsx';

export function MasterRows({ rows, columns, onEdit }) {
  return (
    <div className="master-table-wrap">
      <table className="master-table">
        <thead>
          <tr>
            {columns.map(([key, label]) => (
              <th key={key}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map(([key], index) => (
                <td key={key}>
                  {index === 0 ? (
                    <button type="button" onClick={() => onEdit(row)}>
                      {String(row[key])}
                    </button>
                  ) : (
                    String(row[key])
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function MasterField({ field, label, value, error, onChange }) {
  const choices = field === 'jenis' ? ['sachet', 'kiloan'] : ['mitra', 'kafe'];
  return (
    <label>
      {label}
      {field === 'jenis' || field === 'tipe' ? (
        <select className="input" value={value} onChange={(event) => onChange(event.target.value)}>
          {choices.map((choice) => (
            <option key={choice} value={choice}>
              {choice}
            </option>
          ))}
        </select>
      ) : (
        <input
          className="input"
          value={value ?? ''}
          onChange={(event) =>
            onChange(field === 'harga' ? Number(event.target.value) : event.target.value)
          }
        />
      )}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}
export function MasterForm({ path, columns, draft, setDraft, editing, fields, pending, onSave }) {
  function submit(event) {
    event.preventDefault();
    onSave();
  }
  function changeField(key, value) {
    setDraft({ ...draft, [key]: value });
  }
  return (
    <form className="master-form" onSubmit={submit}>
      {!editing && path === '/produk' && (
        <MasterField
          field="id"
          label="Kode"
          value={draft.id}
          error={fields.id}
          onChange={(value) => changeField('id', value)}
        />
      )}
      {columns
        .filter(([key]) => !(editing && (key === 'kode' || key === 'jenis')))
        .map(([key, label]) => (
          <MasterField
            key={key}
            field={key}
            label={label}
            value={draft[key]}
            error={fields[key]}
            onChange={(value) => changeField(key, value)}
          />
        ))}
      {path === '/pemesan' && <OngkirLocationSearch nama={draft.tujuanOngkirNama} onChange={(tujuan) => setDraft({ ...draft, tujuanOngkirId: tujuan?.id ?? null, tujuanOngkirNama: tujuan?.nama ?? null })} />}
      <button type="submit" disabled={pending}>
        {pending && <span className="spinner" aria-hidden="true" />}Simpan perubahan
      </button>
      <button type="button" onClick={() => setDraft(null)}>
        Batal
      </button>
    </form>
  );
}
