import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { httpClient } from '../api/httpClient.js';

function SearchResults({ search, onChange }) {
  if (search.isError) return <p role="alert">{search.error.response?.data?.error?.message ?? 'Pencarian tujuan gagal.'}</p>;
  if (!search.isSuccess) return null;
  if (!search.data.length) return <p>Lokasi tidak ditemukan.</p>;
  return search.data.map((tujuan) => <button type="button" key={tujuan.id} onClick={() => { onChange(tujuan); search.reset(); }}>Pilih {tujuan.nama}</button>);
}
export function OngkirLocationSearch({ jenis = 'tujuan', nama, onChange }) {
  const [cari, setCari] = useState('');
  const search = useMutation({ mutationFn: async () => (await httpClient.get('/ongkir/tujuan', { params: { cari } })).data.data });
  return <div>
    <label>Cari kota {jenis}<input className="input" value={cari} onChange={(event) => setCari(event.target.value)} /></label>
    <button type="button" disabled={!cari.trim() || search.isPending} onClick={() => search.mutate()}>Cari {jenis}</button>
    <SearchResults search={search} onChange={onChange} />
    {nama && <p>Lokasi terpilih: {nama} <button type="button" onClick={() => onChange(null)}>Hapus {jenis}</button></p>}
  </div>;
}
