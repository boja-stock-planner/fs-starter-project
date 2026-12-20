import { useState } from 'react';
import './master.css';
import { Icon } from '../../shared/ui/Icon.jsx';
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

function RecipeProductPicker({ rows, selected, onSelect }) {
  if (!rows.length) return <RecipeEditor produkId="" />;
  const activeProdukId = selected || rows[0].id;
  return (
    <>
      <label className="recipe-picker">
        Pilih racikan
        <select
          className="input"
          value={activeProdukId}
          onChange={(event) => onSelect(event.target.value)}
        >
          {rows.map((row) => (
            <option key={row.id} value={row.id}>
              {row.nama}
            </option>
          ))}
        </select>
      </label>
      <RecipeEditor produkId={activeProdukId} />
    </>
  );
}

export function ResepPanel() {
  const products = useMaster('/produk');
  const [selected, setSelected] = useState('');
  return (
    <>
      <div className="callout gold recipe-privacy">
        <Icon name="lock" />
        <p className="small">{MASTER_COPY.recipePrivacy}</p>
      </div>
      <div className="recipe-grid">
        <section className="card">
          <div className="card-h">
            <div>
              <h2>{MASTER_COPY.resep}</h2>
            </div>
          </div>
          <QueryState query={products}>
            {(rows) => (
              <RecipeProductPicker rows={rows} selected={selected} onSelect={setSelected} />
            )}
          </QueryState>
        </section>
        <section className="card">
          <div className="card-h">
            <div>
              <h2>{MASTER_COPY.alur}</h2>
            </div>
          </div>
          <ol className="small">
            {MASTER_COPY.recipeSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="small muted">{MASTER_COPY.recipeNote}</p>
        </section>
      </div>
    </>
  );
}
