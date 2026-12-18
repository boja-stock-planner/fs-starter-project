import { useState } from 'react';
import './unggah.css';
import { InlineError } from '../../shared/ui/InlineError.jsx';
import { toast } from '../../shared/ui/Toaster.jsx';
import { UNGGAH_COPY, formatUnggahSummary } from './unggah.copy.js';
import { useUnggah, readUnggahError } from './unggahApi.js';
import { UnggahDrop } from './UnggahDrop.jsx';

function UnggahSummary({ ringkasan }) {
  return (
    <div>
      <p>{formatUnggahSummary(ringkasan)}</p>
      {ringkasan.produkTakDikenal.map((produk) => (
        <p key={produk.teks}>
          {produk.teks}: {produk.baris.join(', ')}
        </p>
      ))}
      {ringkasan.peringatan.map((warning) => (
        <p key={`${warning.baris}-${warning.pesan}`}>
          {warning.baris}: {warning.pesan}
        </p>
      ))}
      {ringkasan.perkiraan?.status === 'selesai' && (
        <p>
          {UNGGAH_COPY.forecastLabel}: <span>{UNGGAH_COPY.forecastActive}</span>
        </p>
      )}
      {ringkasan.perkiraan?.status === 'gagal' && <p>{UNGGAH_COPY.oldForecast}</p>}
    </div>
  );
}
function UnggahActions({ file, ringkasan, pending, onSend }) {
  return (
    <div className="unggah-actions">
      <button
        className="button"
        type="button"
        disabled={!file || pending}
        onClick={() => onSend('pratinjau')}
      >
        {UNGGAH_COPY.preview}
      </button>
      <button
        className="button-primary"
        type="button"
        disabled={!file || !ringkasan || pending}
        onClick={() => onSend('simpan')}
      >
        {UNGGAH_COPY.save}
      </button>
    </div>
  );
}
export function UnggahPanel() {
  const [file, setFile] = useState(null);
  const [ringkasan, setRingkasan] = useState(null);
  const [error, setError] = useState(null);
  const upload = useUnggah();
  function selectFile(chosen) {
    setFile(chosen);
    setRingkasan(null);
    setError(null);
  }
  async function sendFile(mode) {
    try {
      const summary = await upload.mutateAsync({ file, mode });
      setRingkasan(summary);
      setError(null);
      toast.success(mode === 'simpan' ? UNGGAH_COPY.saved : formatUnggahSummary(summary));
    } catch (problem) {
      setError(readUnggahError(problem));
      setRingkasan(null);
    }
  }
  return (
    <section className="card">
      <h2>{UNGGAH_COPY.title}</h2>
      <p>{UNGGAH_COPY.description}</p>
      <UnggahDrop file={file} onSelect={selectFile} />
      <p>{UNGGAH_COPY.columns}</p>
      <UnggahActions
        file={file}
        ringkasan={ringkasan}
        pending={upload.isPending}
        onSend={sendFile}
      />
      {upload.isPending && (
        <p role="status">
          <span className="spinner" aria-hidden="true" />
          {UNGGAH_COPY.loading}
        </p>
      )}
      {error && (
        <>
          <InlineError message={error.message || UNGGAH_COPY.error} />
          {error.galat.map((baris) => (
            <p key={`${baris.baris}-${baris.pesan}`}>
              {baris.baris}: {baris.pesan}
            </p>
          ))}
        </>
      )}
      {ringkasan && <UnggahSummary ringkasan={ringkasan} />}
    </section>
  );
}
