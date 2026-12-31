import { readFileSync, openSync, closeSync, unlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createDatabase } from './database.mjs';
import { parseCsv } from './csv.mjs';

const tables = [
  ['customers', ['customer_id', 'region', 'joined_on']],
  ['products', ['product_id', 'name', 'category', 'price_cents']],
  ['orders', ['order_id', 'customer_id', 'ordered_on', 'channel', 'status']],
  ['order_items', ['order_id', 'product_id', 'quantity', 'unit_price_cents']],
];
const integers = new Set(['customer_id', 'product_id', 'order_id', 'price_cents', 'quantity', 'unit_price_cents']);
function convert(value, column) {
  if (value === '') throw new Error(`${column} cannot be empty`);
  if (integers.has(column)) {
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) throw new Error(`${column} must be a positive safe integer`);
    return Number(value);
  }
  if (column.endsWith('_on')) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value)
      throw new Error(`${column} must be a valid YYYY-MM-DD date`);
  }
  return value;
}

export function importData(directory, destination) {
  // Read and validate CSV before creating the destination. Never overwrite a database.
  const data = tables.map(([name, columns]) => {
    const rows = parseCsv(readFileSync(join(directory, `${name}.csv`), 'utf8'));
    const header = rows.shift();
    if (!header || header.length !== columns.length || new Set(header).size !== columns.length || !columns.every(c => header.includes(c)))
      throw new Error(`${name}.csv must have columns ${columns.join(',')}`);
    const values = rows.map((row, index) => {
      try {
        if (row.length !== header.length) throw new Error('wrong number of fields');
        return columns.map(c => convert(row[header.indexOf(c)], c));
      } catch (error) { throw new Error(`${name}.csv record ${index + 2}: ${error.message}`); }
    });
    return [name, columns, values];
  });
  const target = resolve(destination);
  const fd = openSync(target, 'wx');
  closeSync(fd);
  let db, success = false;
  try {
    db = createDatabase(target);
    db.exec('BEGIN');
    for (const [name, columns, rows] of data) {
      const insert = db.prepare(`INSERT INTO ${name} (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`);
      for (let i = 0; i < rows.length; i++) {
        try { insert.run(...rows[i]); }
        catch (error) { throw new Error(`${name}.csv record ${i + 2}: ${error.message}`); }
      }
    }
    const invalid = db.prepare(`SELECT o.order_id FROM orders o JOIN customers c USING (customer_id)
      WHERE o.ordered_on < c.joined_on LIMIT 1`).get();
    if (invalid) throw new Error(`Order ${invalid.order_id} predates customer registration`);
    const empty = db.prepare(`SELECT order_id FROM orders o WHERE NOT EXISTS
      (SELECT 1 FROM order_items i WHERE i.order_id = o.order_id) LIMIT 1`).get();
    if (empty) throw new Error(`Order ${empty.order_id} has no items`);
    db.exec('COMMIT');
    success = true;
    return Object.fromEntries(data.map(([name, , rows]) => [name, rows.length]));
  } catch (error) {
    if (db) { try { db.exec('ROLLBACK'); } catch {} }
    throw error;
  } finally {
    if (db) db.close();
    // Remove only the file created by this invocation if import failed.
    if (!success) unlinkSync(target);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [directory, destination] = process.argv.slice(2);
  if (!directory || !destination) {
    console.error('Usage: node scripts/import-data.mjs <csv-directory> <new-database.sqlite>');
    process.exitCode = 1;
  } else {
    try { console.log(JSON.stringify(importData(directory, destination), null, 2)); }
    catch (error) { console.error(`Import failed: ${error.message}`); process.exitCode = 1; }
  }
}
