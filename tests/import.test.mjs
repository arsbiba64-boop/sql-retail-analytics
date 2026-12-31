import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { parseCsv } from '../scripts/csv.mjs';
import { importData } from '../scripts/import-data.mjs';
import { readQuery } from '../scripts/database.mjs';

const example = fileURLToPath(new URL('../examples/csv/', import.meta.url));

test('CSV handles BOM, CRLF, quoted commas and escaped quotes', () => {
  assert.deepEqual(parseCsv('\uFEFFa,b\r\n"x,y","a""b\nc"\r\n'), [['a','b'], ['x,y','a"b\nc']]);
  assert.throws(() => parseCsv('a\n"broken'), /Unclosed/);
  assert.throws(() => parseCsv('a\n"x"z'), /Unexpected/);
});

test('import creates a usable database and never overwrites an existing file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'retail-test-'));
  try {
    const target = join(dir, 'sample.sqlite');
    assert.equal(importData(example, target).orders, 4);
    assert.throws(() => importData(example, target), /EEXIST/);
    const db = new DatabaseSync(target, { readOnly: true });
    try {
      assert.equal(db.prepare('SELECT SUM(revenue_cents) AS n FROM completed_orders').get().n, 8700);
      assert.equal(db.prepare(readQuery('01_monthly_kpis')).all().length, 2);
    } finally { db.close(); }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('invalid references and dates fail without leaving a database', () => {
  const dir = mkdtempSync(join(tmpdir(), 'retail-test-'));
  try {
    const csv = join(dir, 'csv');
    cpSync(example, csv, { recursive: true });
    const orders = join(csv, 'orders.csv');
    const original = readFileSync(orders, 'utf8');
    const target = join(dir, 'sample.sqlite');
    writeFileSync(orders, original.replace('1,1,2024-01-10', '1,999,2024-01-10'));
    assert.throws(() => importData(csv, target), /FOREIGN KEY/);
    assert.equal(existsSync(target), false);
    writeFileSync(orders, original.replace('2024-01-10', '2024-02-31'));
    assert.throws(() => importData(csv, target), /valid YYYY-MM-DD/);
    assert.equal(existsSync(target), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
