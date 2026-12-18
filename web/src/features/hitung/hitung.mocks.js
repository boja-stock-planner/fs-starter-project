import { http, HttpResponse } from 'msw';


export const hitungMocks = [
  http.post('/api/v1/hitung-produksi', () => HttpResponse.json({"data":{"totalSachet":4500,"bubukKg":22,"mentahKg":24.4,"giling":[{"nama":"Jahe merah","bubukKg":6,"mentahKg":6.7}],"luar":[{"nama":"Kayu secang","kg":3}],"kemasan":[{"nama":"Sachet","jumlah":4500}],"jadwal":{"hariGiling":1,"hariKemas":2,"mulai":"2026-12-17","selesai":"2026-12-19","sampaiTujuan":"2027-01-02"},"peringatan":["Rempah Pagi 3.000 melebihi saran (2.500); isi gudang bisa melewati masa simpan."]}})),
];
