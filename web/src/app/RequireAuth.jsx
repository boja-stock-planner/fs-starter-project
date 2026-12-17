import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useCurrentAdmin } from '../features/auth/authApi.js';
import { toApiError } from '../shared/api/apiError.js';
import { InlineError } from '../shared/ui/InlineError.jsx';

export function RequireAuth() {
  const { data: admin, error, isPending, refetch } = useCurrentAdmin();
  const location = useLocation();

  if (isPending) return <p>Memuat…</p>;
  if (error && toApiError(error).status !== 401) {
    return <InlineError message={toApiError(error).message} onRetry={refetch} />;
  }
  if (!admin) {
    const lanjut = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/masuk?lanjut=${lanjut}`} replace />;
  }
  return <Outlet />;
}
