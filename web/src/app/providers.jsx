import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { Toaster, toast } from '../shared/ui/Toaster.jsx';
import { onUnauthorized } from '../shared/api/httpClient.js';

function SessionRedirect() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(
    () =>
      onUnauthorized(() => {
        queryClient.clear();
        toast.error('Sesi berakhir, silakan masuk lagi.');
        const lanjut = location.pathname + location.search;
        navigate(`/masuk?lanjut=${encodeURIComponent(lanjut)}`, { replace: true });
      }),
    [location.pathname, location.search, navigate, queryClient],
  );
  return null;
}

export function AppProviders({ children }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <SessionRedirect />
      {children}
      <Toaster />
    </QueryClientProvider>
  );
}
