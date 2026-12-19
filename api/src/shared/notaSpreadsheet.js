import { strToU8, zipSync } from 'fflate';
import { HttpError, validationError } from './httpError.js';
import { UPLOAD_MAX_BYTES, XLSX_MAX_EXPANDED_BYTES } from './uploadLimits.js';

const FILE_TOO_LARGE_STATUS = 413;

export const NOTA_METADATA_PATH = 'boja/nota.json';
export const NOTA_EXPORT_MARKER = 'Boja Stock Planner export v1';
const COLUMNS = ['Tanggal', 'Nama Pemesan', 'Area', 'Detail Pesanan', 'Qty', 'Unit', 'Nominal', 'Total', 'Kode Pemesan', 'No. Pesan'];
const COLUMN_LETTERS = 'ABCDEFGHIJ';
function escapeXml(value) {
  const teks = String(value ?? '');
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(teks)) throw validationError({ ekspor: 'Teks nota mengandung karakter yang tidak dapat diekspor.' });
  return teks.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}
function worksheetRow(values, index) {
  const cells = values.map((value, column) => `<c r="${COLUMN_LETTERS[column]}${index}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`).join('');
  return `<row r="${index}">${cells}</row>`;
}
function buildRows(nota) {
  const rows = [[NOTA_EXPORT_MARKER], [], COLUMNS];
  for (const pesanan of nota) for (const baris of pesanan.baris)
    rows.push([pesanan.tanggal, pesanan.pemesanNama, pesanan.area, baris.nama, baris.qty, baris.unit, baris.qty * baris.harga, pesanan.total, pesanan.pemesanKode, pesanan.no]);
  return rows;
}
export function createNotaWorkbook(nota) {
  const rows = buildRows(nota);
  const files = {
    '[Content_Types].xml': '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="json" ContentType="application/json"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Dtl_Pesanan" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml': `<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.map((row, index) => worksheetRow(row, index + 1)).join('')}</sheetData></worksheet>`,
    [NOTA_METADATA_PATH]: JSON.stringify({ format: 'boja-nota-v1', nota }),
  };
  const entries = Object.fromEntries(Object.entries(files).map(([name, content]) => [name, strToU8(content)]));
  if (Object.values(entries).reduce((jumlah, entry) => jumlah + entry.length, 0) > XLSX_MAX_EXPANDED_BYTES) throw new HttpError(FILE_TOO_LARGE_STATUS, 'FILE_TOO_LARGE', 'File terlalu besar (maks 5 MB).');
  const workbook = Buffer.from(zipSync(entries));
  if (workbook.length > UPLOAD_MAX_BYTES) throw new HttpError(FILE_TOO_LARGE_STATUS, 'FILE_TOO_LARGE', 'File terlalu besar (maks 5 MB).');
  return workbook;
}
