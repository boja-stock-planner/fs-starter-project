import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useCurrentAdmin } from '../features/auth/authApi.js';

export function RequireAuth() {
  const { data: admin, isPending } = useCurrentAdmin();
  const location = useLocation();
  if (isPending) return <p>Memuat…</p>;
  if (!admin) return <Navigate to={`/masuk?lanjut=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return <Outlet />;
}
