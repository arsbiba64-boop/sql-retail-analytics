import { mkdirSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readQuery } from './database.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const [database = join(root, 'retail.sqlite'), output = join(root, 'reports')] = process.argv.slice(2);
const db = new DatabaseSync(resolve(database), { readOnly: true });
const names = ['01_monthly_kpis', '02_category_ranking', '03_cohort_retention', '04_customer_segments', '05_channel_performance'];
const escape = (value) => {
  // Prevent text values from being interpreted as formulas by spreadsheet apps.
  let text = String(value ?? '');
  if (typeof value === 'string' && /^[\s]*[=+@-]|^[\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
};
try {
  const out = resolve(output);
  mkdirSync(out, { recursive: true });
  for (const name of names) {
    const rows = db.prepare(readQuery(name)).all();
    if (!rows.length) continue;
    const columns = Object.keys(rows[0]);
    const csv = [columns.map(escape).join(','), ...rows.map(row => columns.map(c => escape(row[c])).join(','))].join('\n') + '\n';
    writeFileSync(join(out, `${name}.csv`), csv, 'utf8');
    console.log(`${name}: ${rows.length} rows`);
  }
} finally { db.close(); }
