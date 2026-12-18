import { expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { readUnggahan } from './unggah.file.js';
import { validateRows } from './unggah.rules.js';

function createWorkbook(sheetName, extra = {}) {
  const files = {
    '[Content_Types].xml':
      '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels':
      '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': `<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':
      '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml':
      '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Tanggal</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>2026-12-16</t></is></c></row></sheetData></worksheet>',
  };
  const entries = Object.fromEntries(
    Object.entries(files).map(([name, content]) => [name, strToU8(content)]),
  );
  return Buffer.from(zipSync({ ...entries, ...extra }));
}
it('reads Dtl_Pesanan from a real XLSX buffer', async () => {
  const workbook = await readUnggahan({
    originalname: 'pesanan.xlsx',
    buffer: createWorkbook('Dtl_Pesanan'),
  });
  expect(workbook.sheet).toBe('Dtl_Pesanan');
  expect(workbook.rows).toEqual([['Tanggal'], ['2026-12-16']]);
});
it('rejects an XLSX with no Dtl_Pesanan sheet', async () => {
  await expect(
    readUnggahan({ originalname: 'pesanan.xlsx', buffer: createWorkbook('Lain') }),
  ).rejects.toThrow('Sheet Dtl_Pesanan tidak ada');
});

it('rejects an XLSX that expands far beyond its upload size', async () => {
  const bytes = 50 * 1024 * 1024 + 1;
  const workbook = createWorkbook('Dtl_Pesanan', { 'extra.xml': new Uint8Array(bytes) });
  await expect(readUnggahan({ originalname: 'besar.xlsx', buffer: workbook })).rejects.toThrow(
    'File belum bisa dipakai.',
  );
});
it('rejects a malformed ZIP signature as an invalid file', async () => {
  const file = { originalname: 'rusak.xlsx', buffer: Buffer.from('504b030400000000', 'hex') };
  await expect(readUnggahan(file)).rejects.toThrow('File belum bisa dipakai.');
});
it('preserves the row position when the header begins on row three', async () => {
  const sheet =
    '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="3"><c r="A3" t="inlineStr"><is><t>Tanggal</t></is></c></row><row r="4"><c r="A4" t="inlineStr"><is><t>2026-12-16</t></is></c></row></sheetData></worksheet>';
  const buffer = createWorkbook('Dtl_Pesanan', { 'xl/worksheets/sheet1.xml': strToU8(sheet) });
  const workbook = await readUnggahan({ originalname: 'pesanan.xlsx', buffer });
  expect(workbook.rows[2]).toEqual(['Tanggal']);
  expect(workbook.rows[3]).toEqual(['2026-12-16']);
});

it('validates rows from a spreadsheet whose header starts at row three', async () => {
  const header = [
    'No. Pesan',
    'Tanggal',
    'Nama Pemesan',
    'Detail Pesanan',
    'Qty',
    'Unit',
    'Nominal',
  ];
  const values = ['001', '2026-12-16', 'Kedai', 'Racikan', '500', 'pcs', '1000000'];
  const makeRow = (cells, rowNumber) =>
    `<row r="${rowNumber}">${cells.map((cell, index) => `<c r="${String.fromCharCode(65 + index)}${rowNumber}" t="inlineStr"><is><t>${cell}</t></is></c>`).join('')}</row>`;
  const sheet = `<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${makeRow(header, 3)}${makeRow(values, 4)}</sheetData></worksheet>`;
  const buffer = createWorkbook('Dtl_Pesanan', { 'xl/worksheets/sheet1.xml': strToU8(sheet) });
  const workbook = await readUnggahan({ originalname: 'pesanan.xlsx', buffer });
  const checked = validateRows(
    workbook,
    [{ id: 'pemesan', nama: 'Kedai' }],
    [{ id: 'AL', nama: 'Racikan', jenis: 'sachet' }],
  );
  expect(checked.valid).toHaveLength(1);
  expect(checked.valid[0]).toMatchObject({ pemesanId: 'pemesan', produkId: 'AL', baris: 4 });
});
