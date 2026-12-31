import { existsSync } from 'node:fs';
import { createDatabase, loadSampleData } from './database.mjs';

const path = new URL('../retail.sqlite', import.meta.url);
if (existsSync(path)) {
  console.log('retail.sqlite already exists. Remove it manually to rebuild.');
} else {
  const db = createDatabase(path);
  try { loadSampleData(db); } finally { db.close(); }
  console.log('Created retail.sqlite');
}
