import { LAPORAN_COPY } from './laporan.copy.js';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { FeatureSection } from '../../shared/ui/FeatureSection.jsx';

// Acuan tampilan: pagePola() di mockup/index.html.
function RangeFilter() { return <FeatureSection title={LAPORAN_COPY.range} />; }
function JenisToggle() { return <FeatureSection title={LAPORAN_COPY.kind} />; }
function MonthlyBarChart() { return <FeatureSection title={LAPORAN_COPY.monthly} />; }
function OrderGapDots() { return <FeatureSection title={LAPORAN_COPY.gaps} />; }
function TopProducts() { return <FeatureSection title={LAPORAN_COPY.products} />; }
function ConcentrationCard() { return <FeatureSection title={LAPORAN_COPY.concentration} />; }
function ProductionRhythm() { return <FeatureSection title={LAPORAN_COPY.rhythm} />; }

export function LaporanPage() {
  return <>
    <PageHeader eyebrow="Laporan" title={LAPORAN_COPY.title} />
      <RangeFilter />
      <JenisToggle />
      <MonthlyBarChart />
      <OrderGapDots />
      <TopProducts />
      <ConcentrationCard />
      <ProductionRhythm />
  </>;
}
