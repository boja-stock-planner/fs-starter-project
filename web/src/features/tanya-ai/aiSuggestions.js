import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { GENERIC_SUGGESTIONS } from './tanya-ai.copy.js';

const RELEVANT_CACHE_KEYS = new Set(['saran-produksi', 'perkiraan', 'master']);

function readProdukList(queryClient, queryKey) {
  const cached = queryClient.getQueryData(queryKey);
  if (Array.isArray(cached?.data?.produk)) return cached.data.produk;
  if (Array.isArray(cached?.produk)) return cached.produk;
  if (Array.isArray(cached)) return cached;
  return [];
}

function mergeProdukFromCache(queryClient) {
  return {
    saran: readProdukList(queryClient, ['saran-produksi']),
    perkiraan: readProdukList(queryClient, ['perkiraan']),
    master: readProdukList(queryClient, ['master', '/produk']),
  };
}

function pickUrgentName(cached) {
  const urgent = cached.saran.find((row) => row.status === 'segera' || row.status === 'perlu');
  return urgent?.nama ?? cached.saran[0]?.nama ?? cached.master[0]?.nama ?? null;
}

function pickOverstockName(cached) {
  const overstock = cached.saran.find((row) => row.status === 'lebih');
  return overstock?.nama ?? cached.saran[0]?.nama ?? cached.master[0]?.nama ?? null;
}

function pickForecastName(cached) {
  const withForecast = cached.perkiraan.find((row) => row.perkiraan != null);
  return withForecast?.nama ?? cached.saran[0]?.nama ?? cached.master[0]?.nama ?? null;
}

function pickFirstName(cached) {
  return cached.saran[0]?.nama ?? cached.perkiraan[0]?.nama ?? cached.master[0]?.nama ?? null;
}

function buildBerandaSuggestions(cached) {
  const urgentName = pickUrgentName(cached);
  const firstPrompt = urgentName
    ? `Kenapa ${urgentName} perlu dibuat?`
    : GENERIC_SUGGESTIONS.beranda[0];
  return [firstPrompt, GENERIC_SUGGESTIONS.beranda[1], GENERIC_SUGGESTIONS.beranda[2]];
}

function buildGudangSuggestions(cached) {
  const overstockName = pickOverstockName(cached);
  if (!overstockName) return GENERIC_SUGGESTIONS.gudang;
  const hasOverstock = cached.saran.some((row) => row.status === 'lebih');
  const firstPrompt = hasOverstock
    ? `Kenapa ${overstockName} kebanyakan?`
    : `Bagaimana kondisi stok ${overstockName}?`;
  return [firstPrompt, GENERIC_SUGGESTIONS.gudang[1]];
}

function buildPerkiraanSuggestions(cached) {
  const forecastName = pickForecastName(cached);
  const secondPrompt = forecastName
    ? `Seberapa bisa dipercaya perkiraan ${forecastName}?`
    : GENERIC_SUGGESTIONS.perkiraan[1];
  return [GENERIC_SUGGESTIONS.perkiraan[0], secondPrompt];
}

function buildPesananSuggestions(cached) {
  const firstName = pickFirstName(cached);
  if (!firstName) return GENERIC_SUGGESTIONS.pesanan;
  return [...GENERIC_SUGGESTIONS.pesanan, `Berapa permintaan ${firstName} terakhir?`];
}

function buildProduksiSuggestions(cached) {
  const urgentName = pickUrgentName(cached);
  if (!urgentName) return GENERIC_SUGGESTIONS.produksi;
  return [...GENERIC_SUGGESTIONS.produksi, `Kenapa ${urgentName} perlu dibuat?`];
}

function buildPengaturanSuggestions(cached) {
  const forecastName = pickForecastName(cached);
  if (!forecastName) return GENERIC_SUGGESTIONS.pengaturan;
  return [GENERIC_SUGGESTIONS.pengaturan[0], `Seberapa bisa dipercaya perkiraan ${forecastName}?`];
}

const ROUTE_BUILDERS = {
  beranda: buildBerandaSuggestions,
  gudang: buildGudangSuggestions,
  perkiraan: buildPerkiraanSuggestions,
  pesanan: buildPesananSuggestions,
  produksi: buildProduksiSuggestions,
  pengaturan: buildPengaturanSuggestions,
};

export function useAiSuggestions(halaman) {
  const queryClient = useQueryClient();
  const [cached, setCached] = useState(() => mergeProdukFromCache(queryClient));

  useEffect(() => {
    const cache = queryClient.getQueryCache();
    return cache.subscribe((event) => {
      const primaryKey = event?.query?.queryKey?.[0];
      if (RELEVANT_CACHE_KEYS.has(primaryKey)) {
        setCached(mergeProdukFromCache(queryClient));
      }
    });
  }, [queryClient]);

  const builder = ROUTE_BUILDERS[halaman];
  if (builder) return builder(cached);
  return GENERIC_SUGGESTIONS[halaman] ?? GENERIC_SUGGESTIONS.beranda;
}
