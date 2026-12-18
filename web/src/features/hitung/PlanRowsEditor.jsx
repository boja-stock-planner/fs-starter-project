function AddProduct({ candidates, rows, setRows, field, isSachet }) {
  return (
    <button
      type="button"
      className="btn"
      onClick={() =>
        candidates.length &&
        setRows([...rows, { produkId: candidates[0].id, [field]: '' }])
      }
    >
      {isSachet ? 'Tambah racikan' : 'Tambah kiloan'}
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
  return (
    <>
      <h3>{isSachet ? 'Racikan (sachet)' : 'Bubuk kiloan'}</h3>
      {rows.map((row, index) => (
        <div key={index}>
          <select
            aria-label="Racikan"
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
          <input
            aria-label={isSachet ? 'Jumlah sachet' : 'Kg'}
            className="input"
            type="number"
            min="0"
            value={row[field]}
            onChange={(event) => update(index, { [field]: event.target.value })}
          />
          <button
            type="button"
            aria-label="Hapus baris"
            onClick={() =>
              setRows(rows.filter((entry, position) => position !== index))
            }
          >
            ×
          </button>
        </div>
      ))}
      <AddProduct
        candidates={candidates}
        rows={rows}
        setRows={setRows}
        field={field}
        isSachet={isSachet}
      />
    </>
  );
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
    <section className="card">
      <h2>Mau buat apa?</h2>
      <p>Terisi otomatis dari ”Perlu dibuat”. Boleh diubah.</p>
      <button type="button" className="btn" onClick={reset}>
        Isi ulang dari saran
      </button>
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
