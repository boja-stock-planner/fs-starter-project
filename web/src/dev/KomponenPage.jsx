import { useState } from 'react';
import { PageHeader } from '../shared/ui/PageHeader.jsx';
import { Button } from '../shared/ui/button.jsx';
import { Input } from '../shared/ui/input.jsx';
import { Badge } from '../shared/ui/badge.jsx';
import { Icon } from '../shared/ui/Icon.jsx';
import { Card } from '../shared/ui/Card.jsx';
import { Callout } from '../shared/ui/Callout.jsx';
import { EmptyState } from '../shared/ui/EmptyState.jsx';
import { InlineError } from '../shared/ui/InlineError.jsx';
import { Skeleton } from '../shared/ui/Skeleton.jsx';
import { NumberField } from '../shared/ui/NumberField.jsx';
import { StatusChip } from '../shared/ui/StatusChip.jsx';
import { Tabs } from '../shared/ui/Tabs.jsx';
import { DataTable } from '../shared/ui/DataTable.jsx';
import { Drawer } from '../shared/ui/Drawer.jsx';
import { ReasonDialog } from '../shared/ui/ReasonDialog.jsx';
import { toast } from '../shared/ui/Toaster.jsx';

const CONTOH_JUMLAH_KG = 30;
const STATUSES = ['segera', 'perlu', 'aman', 'lebih', 'belum', 'belum-hitung', 'rencana'];
const COLUMNS = [{ key: 'nama', label: 'Nama' }];
const ROWS = [{ id: 'contoh', nama: 'Contoh' }];

function BasicExamples() {
  const [jumlah, setJumlah] = useState(CONTOH_JUMLAH_KG);
  return <Card><h2>Tombol dan isian</h2>
    <Button>Utama</Button> <Button variant="outline">Sekunder</Button> <Button disabled>Nonaktif</Button>
    <Input aria-label="Isian contoh" placeholder="Isian contoh" />
    <NumberField label="Jumlah" unit="kg" value={jumlah} onChange={setJumlah} />
    <NumberField label="Jumlah salah" unit="kg" value={jumlah} onChange={setJumlah} error="Periksa isian." />
    <Badge>Contoh</Badge> <Icon name="home" />
  </Card>;
}
function FeedbackExamples() {
  return <Card><h2>Keadaan</h2>
    {STATUSES.map((status) => <StatusChip key={status} status={status} />)}
    <Callout tone="info">Informasi</Callout><Callout tone="warning">Peringatan</Callout><Callout tone="danger">Kesalahan</Callout>
    <InlineError message="Ada yang tidak beres." onRetry={() => {}} /><Skeleton />
    <EmptyState title="Belum ada data." description="Tambahkan data untuk memulai." />
    <Button onClick={() => toast.success('Perubahan tersimpan.')}>Tampilkan toast</Button>
  </Card>;
}
function LayoutExamples() {
  const [tab, setTab] = useState('pertama');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [reasonOpen, setReasonOpen] = useState(false);
  return <Card><h2>Tata letak</h2>
    <Tabs items={[[ 'pertama', 'Pertama' ], [ 'kedua', 'Kedua' ]]} value={tab} onChange={setTab} label="Contoh tab" />
    <DataTable columns={COLUMNS} rows={ROWS} emptyState="Belum ada data." />
    <DataTable columns={COLUMNS} rows={[]} emptyState="Belum ada data." />
    <Button onClick={() => setDrawerOpen(true)}>Buka panel</Button>
    <Drawer open={drawerOpen} title="Panel contoh" onClose={() => setDrawerOpen(false)}>Isi panel contoh.</Drawer>
    <Button onClick={() => setReasonOpen(true)}>Minta alasan</Button>
    <ReasonDialog open={reasonOpen} title="Alasan" description="Isi alasan perubahan." onConfirm={() => setReasonOpen(false)} onCancel={() => setReasonOpen(false)} />
  </Card>;
}
export function KomponenPage() {
  return <><PageHeader eyebrow="Pengembangan" title="Galeri komponen" /><BasicExamples /><FeedbackExamples /><LayoutExamples /></>;
}
