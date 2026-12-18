import { parse } from 'csv-parse/sync';
import { readSheet, SheetNotFoundError } from 'read-excel-file/node';
import { Open } from 'unzipper-esm';
import { InvalidUnggahanError } from './unggah.errors.js';

const XLSX_MAX_EXPANDED_BYTES = 52_428_800;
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
}
async function readSpreadsheet(buffer) {
  if (!buffer.subarray(0, XLSX_MAGIC.length).equals(XLSX_MAGIC))
    throw invalidFile('File belum bisa dipakai.');
  try {
    await verifyArchive(buffer);
    return { sheet: 'Dtl_Pesanan', rows: await readSheet(buffer, 'Dtl_Pesanan') };
  } catch (error) {
    if (error instanceof InvalidUnggahanError) throw error;
    if (error instanceof SheetNotFoundError)
      throw invalidFile('Sheet Dtl_Pesanan tidak ada di file ini.');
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
