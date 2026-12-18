import { HITUNG_COPY } from './hitung.copy.js';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { FeatureSection } from '../../shared/ui/FeatureSection.jsx';

// Acuan tampilan: pageHitung() di mockup/index.html.
function PlanRowsEditor() { return <FeatureSection title={HITUNG_COPY.plan} />; }
function MaterialTable() { return <FeatureSection title={HITUNG_COPY.materials} />; }
function ScheduleTimeline() { return <FeatureSection title={HITUNG_COPY.schedule} />; }
function CopyWaButton() { return <FeatureSection title={HITUNG_COPY.copy} />; }

export function HitungPage() {
  return <>
    <PageHeader eyebrow="Hitung produksi" title={HITUNG_COPY.title} />
      <PlanRowsEditor />
      <MaterialTable />
      <ScheduleTimeline />
      <CopyWaButton />
  </>;
}
