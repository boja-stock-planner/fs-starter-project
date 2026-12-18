import { useState } from 'react';
import './master.css';
import { MASTER_COPY } from './master.copy.js';
import { useMaster } from './masterApi.js';
import { RecipeEditor } from './RecipeEditor.jsx';
import { MasterTable } from './MasterTable.jsx';
import { QueryState } from './QueryState.jsx';

export function DaftarPanel() {
  return (
    <div className="master-grid">
      <MasterTable
        title="Pemesan"
        path="/pemesan"
        columns={[
          ['nama', 'Nama'],
          ['kode', 'Kode'],
          ['area', 'Area'],
          ['tipe', 'Jenis'],
        ]}
        initial={{ kode: '', nama: '', area: '', tipe: 'mitra' }}
      />
      <MasterTable
        title="Produk & harga"
        path="/produk"
        columns={[
          ['nama', 'Produk'],
          ['jenis', 'Unit'],
          ['harga', 'Harga'],
        ]}
        initial={{ id: '', nama: '', jenis: 'sachet', harga: 0 }}
      />
    </div>
  );
}
export function ResepPanel() {
  const products = useMaster('/produk');
  const [selected, setSelected] = useState('');
  return (
    <>
      <p className="card">{MASTER_COPY.recipePrivacy}</p>
      <div className="card">
        <h2>{MASTER_COPY.resep}</h2>
        <QueryState query={products}>
          {(rows) => (
            <>
              <label>
                Pilih racikan
                <select
                  className="input"
                  value={selected || rows[0]?.id || ''}
                  onChange={(event) => setSelected(event.target.value)}
                >
                  {rows.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.nama}
                    </option>
                  ))}
                </select>
              </label>
              {(selected || rows[0]?.id) && <RecipeEditor produkId={selected || rows[0].id} />}
            </>
          )}
        </QueryState>
      </div>
      <section className="card">
        <h2>{MASTER_COPY.alur}</h2>
        <ol>
          {MASTER_COPY.recipeSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p>{MASTER_COPY.recipeNote}</p>
      </section>
    </>
  );
}
