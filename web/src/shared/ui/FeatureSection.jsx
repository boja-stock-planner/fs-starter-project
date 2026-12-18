import { Card } from './Card.jsx';
import { EmptyState } from './EmptyState.jsx';

export function FeatureSection({ title }) {
  return <Card><h2>{title}</h2><EmptyState title="Bagian ini sedang dibangun." /></Card>;
}
