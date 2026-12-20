import { Link } from 'react-router-dom';
import { Drawer } from '../../shared/ui/Drawer.jsx';
import { Icon } from '../../shared/ui/Icon.jsx';
import { formatTanggalSingkat } from '../../shared/format.js';
import { ProductionActions } from './ProductionActions.jsx';
import {
  CALENDAR_LEGEND_ITEMS,
  PRODUCTION_CHIP_CLASSES,
  PRODUCTION_LABELS,
  PRODUKSI_COPY,
  WEEKDAY_LABELS,
} from './produksi.copy.js';
import {
  buildCalendarDays,
  formatNilaiUnit,
  formatRentangTanggalProduksi,
  formatRincianBaris,
  includesProductionDate,
  isTanggalNonKerja,
  shiftMonth,
} from './produksiFormat.js';

function CalendarEvents({ kalender, tanggal }) {
  if (!kalender) return null;
  return (
    <>
      {kalender.pesanan.filter((order) => order.tanggal === tanggal).map((order) => (
        <span className="production-event pesanan" key={order.id}>No. {order.no} · {order.pemesan.nama}</span>
      ))}
      {kalender.prediksi.filter((order) => order.tanggal === tanggal).map((order) => (
        <span className="production-event prediksi" key={order.pemesanId}>Kira-kira {order.nama}</span>
      ))}
      {kalender.saran.filter((row) => row.tanggal === tanggal).map((row) => (
        <span className="production-event saran" key={row.produkId}>Saran: buat {row.nama}</span>
      ))}
      {kalender.libur.includes(tanggal) && <span className="production-event libur">Libur</span>}
    </>
  );
}

function CalendarCell({ slot, daftarProduksi, kalender, tanggalHariIni, onSelectDate }) {
  if (slot.isKosong) return <span className="production-day empty" />;
  const isHariIni = slot.tanggal === tanggalHariIni;
  const isLibur = isTanggalNonKerja(kalender, slot.tanggal, slot.hariMinggu);
  const kelasSel = `production-day${isHariIni ? ' today' : ''}${isLibur ? ' off' : ''}`;
  const kegiatanProduksi = daftarProduksi.filter((row) => includesProductionDate(row, slot.tanggal));
  return (
    <button type="button" className={kelasSel} aria-labelledby={`tanggal-${slot.tanggal} kegiatan-${slot.tanggal}`} onClick={() => onSelectDate(slot.tanggal)}>
      <span id={`tanggal-${slot.tanggal}`} hidden>Lihat {slot.tanggal}</span>
      <span id={`kegiatan-${slot.tanggal}`}>
      <span className="production-day-number">{slot.nomorHari}</span>
      {kegiatanProduksi.map((row) => (
        <span className={`production-event ${row.status}`} title={row.kode} key={row.id}>
          {row.kode} · {PRODUCTION_LABELS[row.status]}
        </span>
      ))}
      <CalendarEvents kalender={kalender} tanggal={slot.tanggal} />
      </span>
    </button>
  );
}

export function ProductionCalendar({ bulan, daftarProduksi, kalender, tanggalHariIni, onSelectDate, onChangeMonth }) {
  const { labelBulan, slots } = buildCalendarDays(bulan);
  return (
    <section className="card">
      <div className="card-h">
        <div>
          <h2>{labelBulan}</h2>
          <div className="production-legend">
            {CALENDAR_LEGEND_ITEMS.map(([jenis, label]) => (
              <span className="production-legend-item" key={jenis}>
                <i className={`production-swatch ${jenis}`} aria-hidden="true" />{label}
              </span>
            ))}
          </div>
          <p className="xs muted">{PRODUKSI_COPY.calendarHint}</p>
        </div>
        <div className="row production-month-controls">
          <label className="production-month-field">
            <span className="small muted">Pilih bulan</span>
            <input className="input" type="month" value={bulan} onChange={(event) => { if (event.target.value) onChangeMonth(event.target.value); }} />
          </label>
          <button type="button" className="btn sm production-month-arrow" aria-label="Bulan sebelumnya" onClick={() => onChangeMonth(shiftMonth(bulan, -1))}>‹</button>
          <button type="button" className="btn sm production-month-arrow" aria-label="Bulan berikutnya" onClick={() => onChangeMonth(shiftMonth(bulan, 1))}>›</button>
        </div>
      </div>
      <p className="table-scroll-hint">{PRODUKSI_COPY.scrollCalendarHint}</p>
      <div className="production-calendar-wrap" tabIndex={0} role="region" aria-label="Kalender dapat digeser">
        <div className="production-calendar-head">
          {WEEKDAY_LABELS.map((hari) => <span key={hari}>{hari}</span>)}
        </div>
        <div className="production-calendar">
          {slots.map((slot) => (
            <CalendarCell key={slot.key} slot={slot} daftarProduksi={daftarProduksi} kalender={kalender} tanggalHariIni={tanggalHariIni} onSelectDate={onSelectDate} />
          ))}
        </div>
      </div>
    </section>
  );
}

function DayCalendarActivities({ kalender, tanggal }) {
  if (!kalender) return null;
  const daftarPesanan = kalender.pesanan.filter((order) => order.tanggal === tanggal);
  const daftarPrediksi = kalender.prediksi.filter((order) => order.tanggal === tanggal);
  const daftarSaran = kalender.saran.filter((row) => row.tanggal === tanggal);
  return (
    <>
      {daftarSaran.length > 0 && (
        <section className="production-date-detail">
          <h3 className="production-day-heading"><i className="production-swatch saran" aria-hidden="true" />Saran produksi</h3>
          <div className="production-mini-list">
            {daftarSaran.map((row) => (
              <div className="production-mini-row" key={row.produkId}>
                <span>Mulai <b>{row.nama}</b></span>
                {row.perlu != null && <span className="num small muted">±{formatNilaiUnit(row.perlu, 'sachet')}</span>}
              </div>
            ))}
          </div>
        </section>
      )}
      {daftarPesanan.length > 0 && (
        <section className="production-date-detail">
          <h3 className="production-day-heading"><i className="production-swatch pesanan" aria-hidden="true" />Pesanan masuk</h3>
          <div className="production-mini-list">
            {daftarPesanan.map((order) => (
              <div className="production-mini-row" key={order.id}>
                <span><b>{order.pemesan.nama}</b> <span className="xs muted">No. {order.no}</span></span>
                <Link className="btn sm" to={`/pesanan?nota=${order.id}`}>Lihat nota</Link>
              </div>
            ))}
          </div>
        </section>
      )}
      {daftarPrediksi.length > 0 && (
        <section className="production-date-detail">
          <div className="row production-section-top">
            <h3 className="production-day-heading"><i className="production-swatch prediksi" aria-hidden="true" />Kemungkinan pesan</h3>
            <Link className="btn sm" to="/laporan">Lihat pola pesanan</Link>
          </div>
          <div className="production-mini-list">
            {daftarPrediksi.map((order) => <div className="production-mini-row" key={order.pemesanId}><b>{order.nama}</b></div>)}
          </div>
        </section>
      )}
    </>
  );
}

export function ProductionDayDetail({ tanggal, daftarProduksi, kalender, onClose, onEdit }) {
  const kegiatan = daftarProduksi.filter((row) => includesProductionDate(row, tanggal));
  const isLibur = Boolean(tanggal && kalender?.libur?.includes(tanggal));
  const deskripsi = isLibur ? `${tanggal} · ${PRODUKSI_COPY.holidayLabel}` : tanggal;
  return (
    <Drawer open={Boolean(tanggal)} title={`Kegiatan ${formatTanggalSingkat(tanggal || null)}`} description={deskripsi} onClose={onClose}>
      {isLibur && (
        <div className="callout gold production-holiday-callout">
          <Icon name="cal" />
          <div><b>{PRODUKSI_COPY.holidayLabel}</b><p className="small muted">{PRODUKSI_COPY.holidayDetail}</p></div>
        </div>
      )}
      <section className="production-date-detail">
        <div className="row production-section-top">
          <h3 className="production-day-heading"><i className="production-swatch selesai" aria-hidden="true" />Produksi</h3>
          <Link className="btn sm" to={`/hitung?mulai=${tanggal}`}><Icon name="plus" />Rencanakan</Link>
        </div>
        {kegiatan.length > 0 ? (
          <div className="stack production-day-items">
            {kegiatan.map((row) => (
              <div className="production-day-card" key={row.id}>
                <div className="row production-section-top">
                  <b>{row.kode}</b>
                  <span className={PRODUCTION_CHIP_CLASSES[row.status]}>{PRODUCTION_LABELS[row.status]}</span>
                </div>
                <p className="xs muted">{formatRentangTanggalProduksi(row.mulai, row.selesai)}</p>
                <p className="small">{formatRincianBaris(row.baris)}</p>
                <ProductionActions produksi={row} onEdit={(pilihan) => { onClose(); onEdit(pilihan); }} />
              </div>
            ))}
          </div>
        ) : <p className="muted small">{PRODUKSI_COPY.emptyDayProduksi}</p>}
      </section>
      <DayCalendarActivities kalender={kalender} tanggal={tanggal} />
      <div className="drawer-actions">
        <Link className="btn" to={`/hitung?mulai=${tanggal}`}><Icon name="calc" />Rencana baru</Link>
      </div>
    </Drawer>
  );
}
