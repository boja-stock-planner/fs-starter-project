export const UNGGAH_COPY = {
  title: 'Unggah data pesanan',
  description:
    'Pakai file spreadsheet yang sama dengan yang sekarang. Hanya sheet Dtl_Pesanan yang dibaca.',
  action: 'Pilih file',
  drag: 'Tarik file .xlsx ke sini',
  atau: 'atau',
  preview: 'Pratinjau',
  save: 'Simpan',
  loading: 'Membaca file…',
  error: 'File belum bisa dipakai.',
  saved: 'Perubahan tersimpan.',
  oldForecast: 'Perkiraan belum diperbarui.',
  forecastLabel: 'Perkiraan pesanan per racikan',
  forecastActive: 'Dipakai',
  columns: 'Kolom yang dibaca: Tanggal, Nama Pemesan, Area, Detail Pesanan, Qty, Unit, Nominal',
};

export function formatUnggahSummary(ringkasan) {
  const jumlah = ringkasan.barisOk + ringkasan.barisDilewati;
  return `${jumlah} baris diperiksa, ${ringkasan.barisOk} dipakai. ${ringkasan.barisDilewati} dilewati.`;
}
