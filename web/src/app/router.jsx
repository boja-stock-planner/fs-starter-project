import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProviders } from './providers.jsx';
import { RequireAuth } from './RequireAuth.jsx';
import { LoginPage } from '../features/auth/LoginPage.jsx';
import { AppShell } from './AppShell.jsx';
import { NotFoundPage } from './NotFoundPage.jsx';
import { BerandaPage } from '../features/beranda/BerandaPage.jsx';
import { PesananPage } from '../features/pesanan/PesananPage.jsx';
import { ProduksiPage } from '../features/produksi/ProduksiPage.jsx';
import { GudangPage } from '../features/gudang/GudangPage.jsx';
import { LaporanPage } from '../features/laporan/LaporanPage.jsx';
import { PerkiraanPage } from '../features/perkiraan/PerkiraanPage.jsx';
import { HitungPage } from '../features/hitung/HitungPage.jsx';
import { CatatanPage } from '../features/catatan/CatatanPage.jsx';
import { DaftarPanel, ResepPanel } from '../features/master/MasterTabs.jsx';
import { UnggahPanel } from '../features/unggah/UnggahPanel.jsx';
import { KualitasPanel } from '../features/perkiraan/KualitasPanel.jsx';
import { PengaturanPage } from '../features/pengaturan/PengaturanPage.jsx';
import { CaraPage } from '../features/cara/CaraPage.jsx';

const KomponenPage = import.meta.env.DEV ? lazy(() => import('../dev/KomponenPage.jsx').then((module) => ({ default: module.KomponenPage }))) : null;

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppProviders>
        <Routes>
          <Route path="/masuk" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<AppShell />}>
              <Route path="/" element={<BerandaPage />} />
              <Route path="/pesanan" element={<PesananPage />} />
              <Route path="/produksi" element={<ProduksiPage />} />
              <Route path="/gudang" element={<GudangPage />} />
              <Route path="/laporan" element={<LaporanPage />} />
              <Route path="/perkiraan" element={<PerkiraanPage />} />
              <Route path="/hitung" element={<HitungPage />} />
              <Route path="/catatan" element={<CatatanPage />} />
              <Route path="/pengaturan" element={<PengaturanPage tabsContent={{ daftar: <DaftarPanel />, resep: <ResepPanel />, unggah: <UnggahPanel />, kualitas: <KualitasPanel /> }} />} />
              <Route path="/cara" element={<CaraPage />} />
              {import.meta.env.DEV && <Route path="/dev/komponen" element={<Suspense fallback={<p>Memuat…</p>}><KomponenPage /></Suspense>} />}
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </AppProviders>
    </BrowserRouter>
  );
}
