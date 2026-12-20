import { Icon } from '../../shared/ui/Icon.jsx';

function AddProduct({ candidates, rows, setRows, field, isSachet }) {
  return (
    <button
      type="button"
      className="btn sm ghost"
      onClick={() =>
        candidates.length &&
        setRows([...rows, { produkId: candidates[0].id, [field]: '' }])
      }
    >
      <Icon name="plus" />{isSachet ? 'Tambah racikan' : 'Tambah kiloan'}
    </button>
  );
}
function ProductRows({ rows, setRows, products, jenis }) {
  const isSachet = jenis === 'sachet';
  const field = isSachet ? 'qty' : 'kg';
  const candidates = products.filter((product) => product.jenis === jenis);
  const update = (index, patch) =>
    setRows(
      rows.map((row, position) =>
        position === index ? { ...row, ...patch } : row,
      ),
    );
  return <>
      <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Tabel racikan dapat digeser"><table className="tbl hitung-editor-table"><thead><tr><th>{isSachet ? 'Racikan (sachet)' : 'Bubuk kiloan'}</th><th className="r">{isSachet ? 'Jumlah' : 'Kg'}</th><th aria-label="Aksi" /></tr></thead><tbody>
      {rows.map((row, index) => (
        <tr key={index}><td>
          <select
            aria-label={isSachet ? 'Racikan' : 'Produk kiloan'}
            className="input"
            value={row.produkId}
            onChange={(event) =>
              update(index, { produkId: event.target.value })
            }
          >
            {candidates.map((product) => (
              <option key={product.id} value={product.id}>
                {product.nama}
              </option>
            ))}
          </select>
          </td><td className="r"><input
            aria-label={isSachet ? 'Jumlah sachet' : 'Kg'}
            className="input qty num"
            type="number"
            min="0"
            step={isSachet ? '1' : 'any'}
            value={row[field]}
            onChange={(event) => update(index, { [field]: event.target.value })}
          />
          </td><td className="r"><button
            type="button"
            className="btn ghost hitung-remove"
            aria-label="Hapus baris"
            onClick={() =>
              setRows(rows.filter((entry, position) => position !== index))
            }
          >
            <Icon name="trash" />
          </button>
        </td></tr>
      ))}
      {!rows.length && <tr><td colSpan="3" className="muted small">{isSachet ? 'Tambahkan racikan untuk menghitung produksi.' : 'Belum ada. Tambahkan kalau ada pesanan Detox, Kopi Jamu, atau Add Ons.'}</td></tr>}
      </tbody></table></div>
      <AddProduct
        candidates={candidates}
        rows={rows}
        setRows={setRows}
        field={field}
        isSachet={isSachet}
      />
    </>;
}
export function PlanRowsEditor({
  products,
  sachet,
  setSachet,
  kiloan,
  setKiloan,
  reset,
}) {
  return (
    <section className="card hitung-editor">
      <div className="card-h"><div><h2>Mau buat apa?</h2>
      <p className="muted small">Terisi otomatis dari ”Perlu dibuat”. Boleh diubah.</p></div>
      <button type="button" className="btn" onClick={reset}>
        Isi ulang dari saran
      </button></div>
      <ProductRows
        rows={sachet}
        setRows={setSachet}
        products={products}
        jenis="sachet"
      />
      <ProductRows
        rows={kiloan}
        setRows={setKiloan}
        products={products}
        jenis="kiloan"
      />
    </section>
  );
}
