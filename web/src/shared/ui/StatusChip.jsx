import { Badge } from './badge.jsx';
import { STATUS_LABELS } from '../copy/status.js';

export function StatusChip({ status }) {
  const entry = STATUS_LABELS[status];
  return entry ? <Badge className={entry.className}>{entry.label}</Badge> : null;
}
