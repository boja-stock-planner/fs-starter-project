import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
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
    <div role="group" aria-label={label}>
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
    <Card>
      <h3>
        {tugas.id}. {tugas.judul}
      </h3>
      <Link className="btn" to={paths[tugas.hal]}>
        Mulai tugas
      </Link>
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
      <p>Angka-angka ini dipakai di hitungan. Mohon dicek.</p>
      {ASUMSI.map((asumsi, index) => (
        <div key={asumsi}>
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
      <button className="btn" type="button" onClick={copy}>
        Salin catatan
      </button>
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
    <>
      <PageHeader eyebrow="Cara mencoba" title="Coba contoh tampilan ini" />
      <p>
        Ini aplikasi contoh dengan data sintetis. Perubahan angka dasar
        tersimpan.
      </p>
      <Card>
        <h2>Arti warna</h2>
        <div>
          {['segera', 'perlu', 'aman', 'lebih', 'belum'].map((status) => (
            <StatusChip key={status} status={status} />
          ))}
          <span>Hasil AI</span>
        </div>
        <p>Perkiraan · Perlu dibuat · Cukup untuk ±X hari · Kebanyakan</p>
      </Card>
      <Card>
        <h2>Contoh keadaan khusus</h2>
        <p>Untuk melihat tampilan saat ada masalah.</p>
        <Link to="/gudang">Isi gudang belum pernah dihitung</Link>
        <Link to="/pengaturan">Unggah file salah</Link>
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
      <h2>Tugas</h2>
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
      <AssumptionList choices={choices} setChoices={setChoices} />
      <CopyNotes ratings={ratings} notes={notes} choices={choices} />
    </>
  );
}
