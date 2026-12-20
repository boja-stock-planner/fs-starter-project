import { formatRupiah } from '../../shared/format.js';

const PERSEN = 100;
const format = (number) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(number);
const formatOptional = (number) => (number == null ? '–' : format(number));

function sumAvailable(rows, field) {
  const present = rows.filter((row) => row[field] != null);
  if (!present.length) return null;
  return present.reduce((total, row) => total + Number(row[field]), 0);
}

function formatAverage(rataPerNota, jenis) {
  if (rataPerNota == null) return '–';
  return `${format(rataPerNota)} ${jenis === 'kiloan' ? 'kg' : 'sachet'}`;
}

function formatShare(pemesan) {
  if (!pemesan?.nama) return '–';
  if (pemesan.porsi == null) return pemesan.nama;
  return `${pemesan.nama} (${Math.round(pemesan.porsi * PERSEN)}%)`;
}

function formatQty(totalQty, jenis) {
  if (totalQty == null) return '–';
  return jenis === 'kiloan' ? `${format(totalQty)} kg` : format(totalQty);
}

export function ReportSummary({ laporan, jenis }) {
  const key = jenis === 'sachet' ? 'sachet' : 'kg';
  const summary = laporan.ringkasan ?? {};
  const totalQty = summary.qty ?? sumAvailable(laporan.perBulan, key);
  const totalNominal = summary.nilaiPesanan ?? sumAvailable(laporan.perBulan, 'omzet');
  return (
    <div className="kpis laporan-kpis">
      <article className="kpi">
        <p className="eyebrow">{jenis === 'sachet' ? 'Sachet dipesan' : 'Bubuk dipesan'}</p>
        <b className="num">{formatQty(totalQty, jenis)}</b>
      </article>
      <article className="kpi">
        <p className="eyebrow">Nilai pesanan</p>
        <b className="num">{formatRupiah(totalNominal)}</b>
      </article>
      <article className="kpi">
        <p className="eyebrow">Jumlah nota</p>
        <b className="num">{formatOptional(summary.jumlahNota)}</b>
        {laporan.ringkasan == null && <p className="small muted">Agregat nota belum tersedia.</p>}
      </article>
      <article className="kpi">
        <p className="eyebrow">Rata-rata per nota</p>
        <b className="num">{formatAverage(summary.rataPerNota, jenis)}</b>
      </article>
    </div>
  );
}

export function ConcentrationCard({ kartu }) {
  return (
    <section className="card">
      <div className="card-h">
        <div>
          <h2>Wawasan bisnis</h2>
          <p className="small muted">Angka pesanan mengikuti filter; nilai gudang adalah posisi saat ini.</p>
        </div>
      </div>
      <div className="laporan-insights">
        <section>
          <h3>Omzet bulan terakhir dalam filter</h3>
          <b className="num">{formatRupiah(kartu.omzetBulanIni)}</b>
          <p className="small muted">
            Rata-rata 4 bulan sebelumnya: {formatRupiah(kartu.omzetBanding?.rata4Bulan)}
          </p>
        </section>
        <section>
          <h3>Belum lunas</h3>
          <b className="num">{formatRupiah(kartu.belumLunas?.nominal)}</b>
        </section>
        <section>
          <h3>Uang tertahan di gudang</h3>
          <b className="num">{formatRupiah(kartu.uangDiGudang)}</b>
        </section>
        <section>
          <h3>Ketergantungan pemesan</h3>
          <b className="num">{formatShare(kartu.pemesanTerbesar)}</b>
        </section>
      </div>
    </section>
  );
}
