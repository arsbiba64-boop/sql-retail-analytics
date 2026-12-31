# SQL Retail Analytics

A reproducible SQLite toolkit for retail analysts. Import your own order data or generate a synthetic dataset, then run five documented SQL analyses and export CSV reports. No external packages are required.

[Документация на русском](README.ru.md) · [Data format](docs/data-format.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

## Quick start

Install Node.js 22.13 or newer with `node:sqlite` available. From the repository root run

```bash
npm run build
npm run report
npm test
```

The demo generates `retail.sqlite` and exports reports to `reports/`. The seeded dataset contains 1,200 customers, 6,920 orders and 8 products across 2024–2025. All data is synthetic. The database and generated reports are ignored by Git.

## Use your own data

Prepare four CSV files using the [example files](examples/csv/) and [format specification](docs/data-format.md). Then run

```bash
node scripts/import-data.mjs examples/csv my-retail.sqlite
node scripts/report.mjs my-retail.sqlite my-reports
```

The importer validates dates, integer values, references, order status and item presence. It refuses to overwrite an existing database. Report export replaces matching CSV files in the output directory. Keep private data outside the repository.

## Analyses

| Query | Question | Technique |
| --- | --- | --- |
| [Monthly KPIs](sql/01_monthly_kpis.sql) | How do revenue, orders and average order value change? | CTE, `LAG` |
| [Category ranking](sql/02_category_ranking.sql) | Which categories lead each month? | `DENSE_RANK`, partitioning |
| [Cohort retention](sql/03_cohort_retention.sql) | How many customers return in months 0–5? | Cohorts, distinct activity |
| [Customer segments](sql/04_customer_segments.sql) | Which customers are loyal or at risk? | Recency, frequency, monetary value |
| [Channel performance](sql/05_channel_performance.sql) | How do completion rates and revenue compare? | Conditional aggregation |

Revenue includes completed orders only. Cancelled and fully refunded orders are excluded. Amounts use integer cents in storage. Cohorts use the first completed purchase in the available data. Inactive months are filled with zero through the latest completed-order month. Future months are omitted. Customer segmentation uses the day after the latest completed order as its reference date. See [metric definitions](docs/data-format.md#metric-definitions) for assumptions.

## Example findings

The synthetic demo produces 6,277 completed orders and 625,541 currency units of revenue. Mobile generated 210,249, store 210,203.5 and web 205,088.5. Channel revenue alone cannot establish profitability. The January 2024 cohort had 74.7% activity in month 1. These are generator results and do not describe real customers.

## Project layout

```text
sql/            Schema and analytical queries
scripts/        Data generation, CSV import and report export
examples/csv/   Minimal import example
tests/          Automated tests
docs/           Data contract and metric definitions
```

## Development

Run `npm test` before proposing changes. The CI workflow runs tests and the demo on supported Node.js versions. See [CONTRIBUTING.md](CONTRIBUTING.md) for reporting bugs and proposing improvements. The code is available under the [MIT license](LICENSE).
