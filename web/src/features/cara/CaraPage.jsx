import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { StatusChip } from '../../shared/ui/StatusChip.jsx';
import { DataTable } from '../../shared/ui/DataTable.jsx';
import { Card } from '../../shared/ui/Card.jsx';
import { TUGAS, ASUMSI, KEBIASAAN } from './cara.copy.js';

function TaskCard({ tugas }) {
  return <Card><h3>{tugas.id}. {tugas.judul}</h3><ol>{tugas.langkah.map((langkah) => <li key={langkah}>{langkah}</li>)}</ol><p><b>Yang dicek:</b> {tugas.cek}</p></Card>;
}

// Acuan tampilan: pageCara() di mockup/index.html.
export function CaraPage() {
  return <>
    <PageHeader eyebrow="Cara mencoba" title="Coba contoh tampilan ini" />
    <p>Ini aplikasi contoh dengan data sintetis. Perubahan angka dasar tersimpan.</p>
    <Card><h2>Arti warna</h2><div>{['segera', 'perlu', 'aman', 'lebih', 'belum'].map((status) => <StatusChip key={status} status={status} />)}</div><p>Perkiraan · Perlu dibuat · Cukup untuk ±X hari · Kebanyakan</p></Card>
    <Card><h2>Contoh keadaan khusus</h2><p>Untuk melihat tampilan saat ada masalah.</p></Card>
    <Card><h2>Dari kebiasaan sekarang ke aplikasi</h2><p>Urutan kerjanya tetap sama, hanya tempat mencatatnya yang pindah.</p><DataTable columns={[{ key: 'sebelum', label: 'Yang biasa dilakukan' }, { key: 'aplikasi', label: 'Di aplikasi' }]} rows={KEBIASAAN} /></Card>
    <h2>Tugas</h2>
    {TUGAS.map((tugas) => <TaskCard key={tugas.id} tugas={tugas} />)}
    <Card><h2>Apakah anggapan ini benar?</h2><p>Angka-angka ini dipakai di hitungan. Mohon dicek.</p><ul>{ASUMSI.map((asumsi) => <li key={asumsi}>{asumsi}</li>)}</ul></Card>
    <Card><h2>Kirim catatan ke tim</h2><p>Menyalin semua catatan dan jawaban, lalu tempel di WhatsApp ke tim A26-CS232.</p></Card>
  </>;
}
