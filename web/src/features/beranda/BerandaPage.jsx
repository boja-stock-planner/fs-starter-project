import { BERANDA_COPY } from './beranda.copy.js';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { FeatureSection } from '../../shared/ui/FeatureSection.jsx';

// Acuan tampilan: pageBeranda() di mockup/index.html.
function GreetingSummary() { return <FeatureSection title={BERANDA_COPY.greeting} />; }
function PlanList() { return <FeatureSection title={BERANDA_COPY.plans} />; }
function WhyPanel() { return <FeatureSection title={BERANDA_COPY.why} />; }
function UpcomingOrders() { return <FeatureSection title="Pesanan berikutnya" />; }

export function BerandaPage() {
  return <>
    <PageHeader eyebrow="Beranda" title={BERANDA_COPY.title} />
      <GreetingSummary />
      <PlanList />
      <WhyPanel />
      <UpcomingOrders />
  </>;
}
