import { MASTER_COPY } from './master.copy.js';
import { FeatureSection } from '../../shared/ui/FeatureSection.jsx';

// Acuan tampilan: tabDaftar() dan tabResep() di mockup/index.html.
export function DaftarPanel() {
  return <><FeatureSection title={MASTER_COPY.pemesans} /><FeatureSection title={MASTER_COPY.produk} /></>;
}
export function ResepPanel() {
  return <><FeatureSection title={MASTER_COPY.resep} /><FeatureSection title={MASTER_COPY.alur} /></>;
}
