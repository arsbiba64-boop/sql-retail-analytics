# Data format and metrics

## CSV contract

Supply UTF-8 comma-separated files with a header row. Headers may be in any order and must match the columns below exactly. Quoted fields, escaped quotes, CRLF and UTF-8 BOM are supported. Empty values are rejected. Dates must be valid `YYYY-MM-DD` dates. IDs, quantities and prices must be positive safe integers. Prices are in cents of one consistent currency.

| File | Columns |
| --- | --- |
| `customers.csv` | `customer_id,region,joined_on` |
| `products.csv` | `product_id,name,category,price_cents` |
| `orders.csv` | `order_id,customer_id,ordered_on,channel,status` |
| `order_items.csv` | `order_id,product_id,quantity,unit_price_cents` |

Customer, product and order IDs must be unique in their respective files. Each order must reference an existing customer and contain at least one item. Each item must reference an existing product and order. An order may contain each product once. Orders cannot predate customer registration. Accepted channels are `web`, `mobile` and `store`. Accepted statuses are `completed`, `cancelled` and `refunded`.

The importer creates a new SQLite file. On validation failure it removes only the new incomplete file. It reads the CSV files into memory, so very large datasets may require a streaming importer. The original files are never modified.

## Metric definitions

- **Revenue** is quantity multiplied by the historical unit price on completed orders. Taxes, shipping, discounts outside the recorded price and partial refunds are not modeled.
- **Average order value** is completed revenue divided by completed orders.
- **Month-over-month growth** compares revenue with the previous calendar month. It is null when that month has no completed orders in the data.
- **Category rank** uses dense ranking by revenue within each month. Ties share a rank.
- **Retention** is the percentage of customers in a first-purchase cohort who completed a purchase in the indicated month. Months with no activity are zero-filled up to the month of the latest completed order. Later months are omitted. This assumes continuous data coverage; check source completeness before interpreting zeros.
- **Segments** are assigned in order. `at_risk` means more than 90 days since the last completed purchase. `loyal` requires at least four completed orders and 200 currency units of revenue. Remaining customers are `one_time` or `regular`.
- **Channel completion rate** is completed orders divided by all orders for that channel.
