import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const schema = readFileSync(new URL('../sql/schema.sql', import.meta.url), 'utf8');

export function createDatabase(path = ':memory:') {
  const db = new DatabaseSync(path);
  try { db.exec(schema); } catch (error) { db.close(); throw error; }
  return db;
}

export function loadSampleData(db) {
  // Seeded generator makes the synthetic dataset reproducible.
  let state = 20251231;
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const integer = (n) => Math.floor(random() * n);
  const iso = (date) => date.toISOString().slice(0, 10);
  const regions = ['North', 'South', 'East', 'West'];
  const channels = ['web', 'mobile', 'store'];
  const products = [
    ['Notebook', 'Stationery', 450], ['Pen set', 'Stationery', 650],
    ['Desk lamp', 'Home', 3900], ['Mug', 'Home', 1250],
    ['USB hub', 'Electronics', 4200], ['Headphones', 'Electronics', 7900],
    ['Tote bag', 'Accessories', 1800], ['Backpack', 'Accessories', 5600]
  ];
  const customerInsert = db.prepare('INSERT INTO customers VALUES (?, ?, ?)');
  const productInsert = db.prepare('INSERT INTO products VALUES (?, ?, ?, ?)');
  const orderInsert = db.prepare('INSERT INTO orders VALUES (?, ?, ?, ?, ?)');
  const itemInsert = db.prepare('INSERT INTO order_items VALUES (?, ?, ?, ?)');
  const customers = [];
  db.exec('BEGIN');
  try {
    for (let id = 1; id <= 1200; id++) {
      const joined = iso(new Date(Date.UTC(2023, 11, 1 + integer(730))));
      customers.push({ id, joined });
      customerInsert.run(id, regions[integer(regions.length)], joined);
    }
    products.forEach(([name, category, price], i) => productInsert.run(i + 1, name, category, price));
    let orderId = 0;
    for (let month = 0; month < 24; month++) {
      const count = 220 + month * 5 + (month % 12 === 11 ? 130 : 0);
      const days = new Date(Date.UTC(2024, month + 1, 0)).getUTCDate();
      for (let j = 0; j < count; j++) {
        const date = iso(new Date(Date.UTC(2024, month, 1 + integer(days))));
        const eligible = customers.filter(c => c.joined <= date);
        const customer = eligible[integer(eligible.length)];
        const statusRoll = random();
        const status = statusRoll < 0.06 ? 'cancelled' : statusRoll < 0.09 ? 'refunded' : 'completed';
        const id = ++orderId;
        orderInsert.run(id, customer.id, date, channels[integer(3)], status);
        const first = integer(products.length);
        const selected = new Set([first]);
        if (random() < 0.55) selected.add((first + 1 + integer(products.length - 1)) % products.length);
        for (const index of selected) itemInsert.run(id, index + 1, 1 + integer(3), products[index][2]);
      }
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function readQuery(name) {
  return readFileSync(new URL(`../sql/${name}.sql`, import.meta.url), 'utf8');
}
