import { GUDANG_COPY } from './gudang.copy.js';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { FeatureSection } from '../../shared/ui/FeatureSection.jsx';

// Acuan tampilan: pageGudang() di mockup/index.html.
function StockCountForm() { return <FeatureSection title={GUDANG_COPY.count} />; }
function LastCountInfo() { return <FeatureSection title={GUDANG_COPY.last} />; }

export function GudangPage() {
  return <>
    <PageHeader eyebrow="Isi gudang" title={GUDANG_COPY.title} />
      <StockCountForm />
      <LastCountInfo />
  </>;
}
