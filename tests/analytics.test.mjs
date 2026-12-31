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
