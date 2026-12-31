import { mkdirSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { readQuery } from './database.mjs';

const db = new DatabaseSync(new URL('../retail.sqlite', import.meta.url), { readOnly: true });
const names = ['01_monthly_kpis', '02_category_ranking', '03_cohort_retention', '04_customer_segments', '05_channel_performance'];
const escape = (value) => '"' + String(value ?? '').replaceAll('"', '""') + '"';
try {
  const out = new URL('../reports/', import.meta.url);
  mkdirSync(out, { recursive: true });
  for (const name of names) {
    const rows = db.prepare(readQuery(name)).all();
    if (!rows.length) continue;
    const columns = Object.keys(rows[0]);
    const csv = [columns.map(escape).join(','), ...rows.map(row => columns.map(c => escape(row[c])).join(','))].join('\n') + '\n';
    writeFileSync(new URL(`${name}.csv`, out), csv, 'utf8');
    console.log(`${name}: ${rows.length} rows`);
  }
} finally { db.close(); }
