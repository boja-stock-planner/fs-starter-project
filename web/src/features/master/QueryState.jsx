import { toApiError } from '../../shared/api/apiError.js';
import { InlineError } from '../../shared/ui/InlineError.jsx';
import { Skeleton } from '../../shared/ui/Skeleton.jsx';
export function QueryState({ query, children }) {
  if (query.isPending) return <Skeleton />;
  if (query.error)
    return <InlineError message={toApiError(query.error).message} onRetry={query.refetch} />;
  return children(query.data);
}
