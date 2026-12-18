import { UNGGAH_COPY } from './unggah.copy.js';
export function UnggahDrop({ file, onSelect }) {
  function dropFile(event) {
    event.preventDefault();
    onSelect(event.dataTransfer.files[0]);
  }
  return (
    <div className="unggah-drop" onDragOver={(event) => event.preventDefault()} onDrop={dropFile}>
      <b>{UNGGAH_COPY.drag}</b>
      <span>{UNGGAH_COPY.atau}</span>
      <label className="button-primary unggah-file-label">
        {UNGGAH_COPY.action}
        <input
          className="unggah-file-input"
          type="file"
          accept=".csv,.xlsx"
          onChange={(event) => onSelect(event.target.files[0])}
        />
      </label>
      {file && <span>{file.name}</span>}
    </div>
  );
}
