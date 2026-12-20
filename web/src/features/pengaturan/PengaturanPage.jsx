import { useSearchParams } from 'react-router-dom';
import './pengaturan.css';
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
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('tab');
  const tab = TABS.some(([key]) => key === requested) ? requested : 'angka';
  function setTab(key) {
    const next = new URLSearchParams(searchParams);
    next.set('tab', key);
    setSearchParams(next, { replace: true });
  }
  function navigateTab(event) {
    if (event.target.getAttribute('role') !== 'tab') return;
    const direction = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    const position = TABS.findIndex(([key]) => key === tab);
    const nextPosition = (position + direction + TABS.length) % TABS.length;
    setTab(TABS[nextPosition][0]);
    event.currentTarget.querySelectorAll('[role="tab"]')[nextPosition].focus();
  }
  return (
    <div className="pengaturan-page">
      <PageHeader eyebrow="Pengaturan" title="Angka dasar, resep, dan data" />
      <div className="pengaturan-tabs" onKeyDown={navigateTab}><Tabs items={TABS} value={tab} onChange={setTab} label="Bagian pengaturan" /></div>
      <div className="pengaturan-content">{tab === 'angka' ? <AngkaDasarTab /> : tabsContent[tab] || <p className="card">Bagian ini sedang dibangun.</p>}</div>
    </div>
  );
}
