import { useEffect } from 'react';

export function usePageTitle(judul) {
  useEffect(() => { document.title = `${judul} · Boja Factory`; }, [judul]);
}
