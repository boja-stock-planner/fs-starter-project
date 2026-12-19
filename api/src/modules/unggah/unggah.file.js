import { parse } from 'csv-parse/sync';
import { readSheet, SheetNotFoundError } from 'read-excel-file/node';
import { Open } from 'unzipper-esm';
import { XLSX_MAX_EXPANDED_BYTES } from '../../shared/uploadLimits.js';
import { NOTA_EXPORT_MARKER, NOTA_METADATA_PATH } from '../../shared/notaSpreadsheet.js';
import { validateNotaMetadata } from './unggah.metadata.js';
import { InvalidUnggahanError } from './unggah.errors.js';

const XLSX_MAGIC = Buffer.from('504b0304', 'hex');
const invalidFile = (message) => new InvalidUnggahanError(message);

export async function readUnggahan(file) {
  const nama = file.originalname.toLowerCase();
  if (nama.endsWith('.xlsx')) return readSpreadsheet(file.buffer);
  if (nama.endsWith('.csv')) return readCsv(file.buffer);
  throw invalidFile('File belum bisa dipakai. Hanya .xlsx atau .csv.');
}
async function countExpandedBytes(stream, remaining) {
  let bytes = 0;
  for await (const chunk of stream) {
    bytes += chunk.length;
    if (bytes > remaining) {
      stream.destroy();
      throw invalidFile('File belum bisa dipakai.');
    }
  }
  return bytes;
}
async function verifyArchive(buffer) {
  const archive = await Open.buffer(buffer);
  let expandedBytes = 0;
  for (const entry of archive.files) {
    expandedBytes += await countExpandedBytes(
      entry.stream(),
      XLSX_MAX_EXPANDED_BYTES - expandedBytes,
    );
  }
  return archive;
}
async function readNotaMetadata(archive) {
  const entries = archive.files.filter((entry) => entry.path === NOTA_METADATA_PATH);
  if (entries.length > 1) throw invalidFile('File belum bisa dipakai.');
  if (!entries.length) return undefined;
  return validateNotaMetadata(JSON.parse((await entries[0].buffer()).toString('utf8')));
}
function createSpreadsheet(rows, metadata) {
  if (rows[0]?.[0] === NOTA_EXPORT_MARKER && !metadata) throw invalidFile('File belum bisa dipakai. Keterangan nota tidak ditemukan.');
  if (metadata) return { sheet: 'Dtl_Pesanan', rows, metadata };
  return { sheet: 'Dtl_Pesanan', rows };
}
async function readSpreadsheet(buffer) {
  if (!buffer.subarray(0, XLSX_MAGIC.length).equals(XLSX_MAGIC)) throw invalidFile('File belum bisa dipakai.');
  try {
    const archive = await verifyArchive(buffer);
    const metadata = await readNotaMetadata(archive);
    const rows = await readSheet(buffer, 'Dtl_Pesanan');
    return createSpreadsheet(rows, metadata);
  } catch (error) {
    if (error instanceof InvalidUnggahanError) throw error;
    if (error instanceof SheetNotFoundError) throw invalidFile('Sheet Dtl_Pesanan tidak ada di file ini.');
    throw invalidFile('File belum bisa dipakai.');
  }
}
function readCsv(buffer) {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    if (
      /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text) ||
      buffer.subarray(0, XLSX_MAGIC.length).equals(XLSX_MAGIC)
    )
      throw new Error('binary');
    const records = parse(text, {
      bom: true,
      relax_column_count: true,
      skip_empty_lines: false,
      // eslint-disable-next-line id-denylist -- csv-parse requires this option name.
      info: true,
    });
    let line = 1;
    const lineNumbers = records.map((record) => {
      const start = line;
      line = record.info.lines + 1;
      return start;
    });
    return { sheet: null, rows: records.map((record) => record.record), lineNumbers };
  } catch {
    throw invalidFile('File belum bisa dipakai.');
  }
}
