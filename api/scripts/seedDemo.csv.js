import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'csv-parse/sync';

export async function readSeedCsv(seedDir, table) {
  const content = await readFile(join(seedDir, `${table}.csv`), 'utf8');
  return parse(content, { columns: true, cast: false, skip_empty_lines: true });
}
