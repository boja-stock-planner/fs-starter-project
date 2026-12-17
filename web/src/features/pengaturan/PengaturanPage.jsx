import { useState } from 'react';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { AngkaDasarTab } from './AngkaDasarTab.jsx';

const TABS = [
  ['angka', 'Angka dasar'],
  ['daftar', 'Daftar pemesan & produk'],
  ['resep', 'Resep racikan'],
  ['unggah', 'Unggah data pesanan'],
  ['kualitas', 'Kualitas perkiraan'],
];

export function PengaturanPage() {
  const [tab, setTab] = useState('angka');
  return (
    <>
      <PageHeader eyebrow="Pengaturan" title="Angka dasar, resep, dan data" />
      <div className="tabs" role="tablist" aria-label="Bagian pengaturan">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <select
        className="input tab-select"
        aria-label="Bagian pengaturan"
        value={tab}
        onChange={(event) => setTab(event.target.value)}
      >
        {TABS.map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      {tab === 'angka' ? <AngkaDasarTab /> : <p className="card">Bagian ini sedang dibangun.</p>}
    </>
  );
}
