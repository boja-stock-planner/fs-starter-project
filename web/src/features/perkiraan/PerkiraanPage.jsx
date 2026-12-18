import { PERKIRAAN_COPY } from './perkiraan.copy.js';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { FeatureSection } from '../../shared/ui/FeatureSection.jsx';

// Acuan tampilan: pagePerkiraan() di mockup/index.html.
function ForecastTotal() { return <FeatureSection title={PERKIRAAN_COPY.total} />; }
function ForecastRow() { return <FeatureSection title={PERKIRAAN_COPY.rows} />; }
function ForecastDrawer() { return <FeatureSection title={PERKIRAAN_COPY.detail} />; }

export function PerkiraanPage() {
  return <>
    <PageHeader eyebrow="Perkiraan pesanan" title={PERKIRAAN_COPY.title} />
      <ForecastTotal />
      <ForecastRow />
      <ForecastDrawer />
  </>;
}
