import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase, loadSampleData, readQuery } from '../scripts/database.mjs';

test('sample data and analytical queries are consistent', () => {
  const db = createDatabase();
  try {
    loadSampleData(db);
    assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
    const total = db.prepare('SELECT SUM(revenue_cents) AS n FROM completed_orders').get().n;
    const monthly = db.prepare(readQuery('01_monthly_kpis')).all();
    assert.equal(monthly.length, 24);
    assert.equal(monthly[0].mom_growth_pct, null);
    assert.equal(Math.round(monthly.reduce((sum, row) => sum + row.revenue, 0) * 100), total);
    const cohorts = db.prepare(readQuery('03_cohort_retention')).all();
    assert.ok(cohorts.length > 24);
    assert.ok(cohorts.every(row => row.active_customers <= row.cohort_size && row.retention_pct <= 100));
    assert.ok(cohorts.filter(row => row.month_number === 0).every(row => row.retention_pct === 100));
    const segments = db.prepare(readQuery('04_customer_segments')).all();
    const active = db.prepare('SELECT COUNT(DISTINCT customer_id) AS n FROM completed_orders').get().n;
    assert.equal(segments.reduce((sum, row) => sum + row.customers, 0), active);
    const channels = db.prepare(readQuery('05_channel_performance')).all();
    assert.equal(Math.round(channels.reduce((sum, row) => sum + row.revenue, 0) * 100), total);
    const ranks = db.prepare(readQuery('02_category_ranking')).all();
    assert.ok(ranks.length > 0 && ranks.every(row => row.sales_rank <= 3));
  } finally { db.close(); }
});

test('sparse months use calendar growth and zero-fill only observed cohort periods', () => {
  const db = createDatabase();
  try {
    db.exec(`
      INSERT INTO customers VALUES (1, 'North', '2024-01-01'), (2, 'South', '2024-01-01');
      INSERT INTO products VALUES (1, 'Notebook', 'Stationery', 1000);
      INSERT INTO orders VALUES
        (1, 1, '2024-01-10', 'web', 'completed'),
        (2, 2, '2024-03-10', 'web', 'completed'),
        (3, 1, '2024-05-10', 'web', 'completed'),
        (4, 1, '2024-06-10', 'web', 'completed');
      INSERT INTO order_items VALUES (1, 1, 1, 1000), (2, 1, 1, 1000),
        (3, 1, 1, 1000), (4, 1, 2, 1000);
    `);
    const monthly = db.prepare(readQuery('01_monthly_kpis')).all();
    assert.deepEqual(monthly.map(r => r.mom_growth_pct), [null, null, null, 100]);
    const cohorts = db.prepare(readQuery('03_cohort_retention')).all();
    const january = cohorts.filter(r => r.cohort_month === '2024-01');
    assert.deepEqual(january.map(r => r.retention_pct), [100, 0, 0, 0, 100, 100]);
    const march = cohorts.filter(r => r.cohort_month === '2024-03');
    assert.deepEqual(march.map(r => r.month_number), [0, 1, 2, 3]);
  } finally { db.close(); }
});
