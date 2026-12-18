import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { httpClient } from "../../shared/api/httpClient.js";
export function useGudang() {
  return useQuery({
    queryKey: ["gudang"],
    queryFn: async () => (await httpClient.get("/gudang")).data.data,
  });
}
export function useProdukGudang() {
  return useQuery({
    queryKey: ["produk-gudang"],
    queryFn: async () =>
      (await httpClient.get("/produk")).data.data.filter(
        (produk) => produk.jenis === "sachet" && produk.aktif,
      ),
  });
}
export function useSaveCount() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (baris) =>
      (await httpClient.post("/gudang/hitung-rak", { baris })).data.data,
    onSuccess: () => client.invalidateQueries({ queryKey: ["gudang"] }),
  });
}
