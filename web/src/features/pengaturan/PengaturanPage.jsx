import { useState } from 'react';
import { Tabs } from '../../shared/ui/Tabs.jsx';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { AngkaDasarTab } from './AngkaDasarTab.jsx';

const TABS = [
  ['angka', 'Angka dasar'],
  ['daftar', 'Daftar pemesan & produk'],
  ['resep', 'Resep racikan'],
  ['unggah', 'Unggah data pesanan'],
  ['kualitas', 'Kualitas perkiraan'],
];

export function PengaturanPage({ tabsContent = {} }) {
  const [tab, setTab] = useState('angka');
  return (
    <>
      <PageHeader eyebrow="Pengaturan" title="Angka dasar, resep, dan data" />
      <Tabs items={TABS} value={tab} onChange={setTab} label="Bagian pengaturan" />
      {tab === 'angka' ? <AngkaDasarTab /> : tabsContent[tab] || <p className="card">Bagian ini sedang dibangun.</p>}
    </>
  );
}
