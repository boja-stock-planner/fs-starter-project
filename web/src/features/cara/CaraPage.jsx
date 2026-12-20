import { useState } from 'react';
import './cara.css';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { Icon } from '../../shared/ui/Icon.jsx';
import { StatusChip } from '../../shared/ui/StatusChip.jsx';
import { DataTable } from '../../shared/ui/DataTable.jsx';
import { Card } from '../../shared/ui/Card.jsx';
import { TUGAS, ASUMSI, KEBIASAAN } from './cara.copy.js';
const paths = {
  beranda: '/',
  hitung: '/hitung',
  gudang: '/gudang',
  pola: '/laporan',
  pengaturan: '/pengaturan',
  pesanan: '/pesanan',
  produksi: '/produksi',
};
function Choices({ label, options, value, select }) {
  return (
    <div className="cara-choices" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          className="btn"
          type="button"
          key={option}
          aria-pressed={value === option}
          onClick={() => select(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
function TaskCard({ tugas, rating, setRating, note, setNote }) {
  return (
    <Card className="cara-task">
      <div className="card-h"><h3>
        {tugas.id}. {tugas.judul}
      </h3>
      <Link className="btn sm" to={`${paths[tugas.hal]}${tugas.tab ? `?tab=${tugas.tab}` : ''}`}>
        Mulai tugas
      </Link></div>
      <ol>
        {tugas.langkah.map((langkah) => (
          <li key={langkah}>{langkah}</li>
        ))}
      </ol>
      <p>
        <b>Yang dicek:</b> {tugas.cek}
      </p>
      <Choices
        label={`Penilaian ${tugas.id}`}
        options={['Mudah', 'Agak bingung', 'Bingung']}
        value={rating}
        select={setRating}
      />
      <textarea
        className="input"
        placeholder="Catatan (opsional)"
        aria-label={`Catatan ${tugas.id}`}
        value={note ?? ''}
        onChange={(event) => setNote(event.target.value)}
      />
    </Card>
  );
}
function AssumptionList({ choices, setChoices }) {
  return (
    <Card>
      <h2>Apakah anggapan ini benar?</h2>
      <p className="muted small">Ini anggapan untuk ditinjau, bukan pembacaan pengaturan aktif. Cocokkan nilainya dengan Pengaturan sebelum dipakai.</p>
      {ASUMSI.map((asumsi, index) => (
        <div className="cara-assumption" key={asumsi}>
          <p>{asumsi}</p>
          <Choices
            label={asumsi}
            options={['Sesuai', 'Tidak sesuai', 'Belum yakin']}
            value={choices[index]}
            select={(value) => setChoices({ ...choices, [index]: value })}
          />
        </div>
      ))}
    </Card>
  );
}
function CopyNotes({ ratings, notes, choices }) {
  const [message, setMessage] = useState('');
  const text = [
    ...TUGAS.map(
      (task) =>
        `${task.id}. ${task.judul}: ${ratings[task.id] ?? '–'} ${notes[task.id] ?? ''}`,
    ),
    ...ASUMSI.map((asumsi, index) => `${asumsi}: ${choices[index] ?? '–'}`),
  ].join('\n');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Catatan disalin. Tempel di WhatsApp ke tim.');
    } catch {
      setMessage('Salin manual');
    }
  };
  return (
    <Card>
      <h2>Kirim catatan ke tim</h2>
      <p>
        Menyalin semua catatan dan jawaban, lalu tempel di WhatsApp ke tim
        A26-CS232.
      </p>
      <div className="cara-copy-actions">
        <button className="btn primary" type="button" onClick={copy}>
          <Icon name="copy" />Salin catatan
        </button>
      </div>
      <p role="status">{message}</p>
      {message === 'Salin manual' && (
        <label>
          Tekan lama lalu pilih Salin.
          <textarea className="input" readOnly value={text} />
        </label>
      )}
    </Card>
  );
}
export function CaraPage() {
  const [ratings, setRatings] = useState({});
  const [notes, setNotes] = useState({});
  const [choices, setChoices] = useState({});
  return (
    <div className="cara-page">
      <PageHeader eyebrow="Cara mencoba" title="Coba alur kerja aplikasi">
      <p className="lead">Pesanan, produksi, hitung rak, dan perubahan pengaturan yang disimpan akan tercatat. Penilaian dan catatan mencoba di halaman ini hanya bertahan selama halaman terbuka.</p></PageHeader>
      <Card>
        <h2>Arti warna</h2>
        <div className="row cara-legend">
          {['segera', 'perlu', 'aman', 'lebih', 'belum'].map((status) => (
            <StatusChip key={status} status={status} />
          ))}
          <span className="chip cara-ai-chip"><Icon name="spark" />Hasil AI</span>
        </div>
        <dl className="cara-terms">
          <div><dt>Perkiraan</dt><dd>kira-kira laku berapa dalam 30 hari ke depan</dd></div>
          <div><dt>Perlu dibuat</dt><dd>sachet yang sebaiknya diproduksi sekarang</dd></div>
          <div><dt>Cukup untuk ±X hari</dt><dd>isi gudang habis kira-kira dalam X hari</dd></div>
          <div><dt>Kebanyakan</dt><dd>isi gudang lebih lama dari batas simpan, bisa apek</dd></div>
        </dl>
      </Card>
      <Card>
        <h2>Periksa keadaan khusus</h2>
        <p className="muted">Buka halaman terkait untuk melihat keadaan data saat ini.</p>
        <div className="row"><Link className="btn" to="/gudang">Buka Isi gudang</Link>
        <Link className="btn" to="/pengaturan?tab=unggah">Buka Unggah data pesanan</Link></div>
      </Card>
      <Card>
        <h2>Dari kebiasaan sekarang ke aplikasi</h2>
        <p>Urutan kerjanya tetap sama, hanya tempat mencatatnya yang pindah.</p>
        <DataTable
          columns={[
            { key: 'sebelum', label: 'Yang biasa dilakukan' },
            { key: 'aplikasi', label: 'Di aplikasi' },
          ]}
          rows={KEBIASAAN}
        />
      </Card>
      <h2>Tugas</h2><div className="cara-tasks">
      {TUGAS.map((tugas) => (
        <TaskCard
          key={tugas.id}
          tugas={tugas}
          rating={ratings[tugas.id]}
          setRating={(rating) => setRatings({ ...ratings, [tugas.id]: rating })}
          note={notes[tugas.id]}
          setNote={(note) => setNotes({ ...notes, [tugas.id]: note })}
        />
      ))}
      </div><AssumptionList choices={choices} setChoices={setChoices} />
      <CopyNotes ratings={ratings} notes={notes} choices={choices} />
    </div>
  );
}
