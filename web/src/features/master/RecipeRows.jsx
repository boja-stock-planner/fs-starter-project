function RecipeRow({ entry, pilihan, onChange, onRemove }) {
  return (
    <div className="master-recipe-row">
      <input
        className="input"
        aria-label="Nama bahan"
        list="daftar-bahan"
        value={entry.nama}
        onChange={(event) => {
          const nama = event.target.value;
          const cocok = pilihan.filter((baris) => baris.nama === nama);
          const bahanLama = cocok.length === 1 ? cocok[0] : undefined;
          onChange({ nama, bahanId: bahanLama?.id, cara: bahanLama?.cara || entry.cara, isAmbiguous: cocok.length > 1 });
        }}
      />
      <input
        className="input"
        aria-label="Takaran"
        type="number"
        step="0.1"
        value={entry.jumlah}
        onChange={(event) => onChange({ jumlah: event.target.value })}
      />
      <select
        className="input"
        aria-label="Masuk ke"
        value={entry.cara}
        onChange={(event) => onChange({ cara: event.target.value, bahanId: undefined })}
      >
        <option value="giling">Digiling</option>
        <option value="luar">Luar kantong</option>
        <option value="kemasan">Kemasan</option>
      </select>
      <button className="button" type="button" aria-label="Hapus baris" onClick={onRemove}>
        Hapus
      </button>
    </div>
  );
}
export function RecipeRows({ bahan, setBahan, pilihan }) {
  function changeBahan(index, perubahan) {
    setBahan(
      bahan.map((baris, position) => (position === index ? { ...baris, ...perubahan } : baris)),
    );
  }
  function removeBahan(index) {
    setBahan(bahan.filter((baris, position) => position !== index));
  }
  return (
    <>
      <datalist id="daftar-bahan">
        {pilihan.map((baris) => (
          <option key={baris.id} value={baris.nama} />
        ))}
      </datalist>
      {bahan.map((entry, index) => (
        <RecipeRow
          key={index}
          entry={entry}
          pilihan={pilihan}
          onChange={(perubahan) => changeBahan(index, perubahan)}
          onRemove={() => removeBahan(index)}
        />
      ))}
    </>
  );
}
