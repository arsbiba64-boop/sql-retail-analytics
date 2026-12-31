PRAGMA foreign_keys = ON;

CREATE TABLE customers (
    customer_id INTEGER PRIMARY KEY,
    region TEXT NOT NULL,
    joined_on TEXT NOT NULL
);
CREATE TABLE products (
    product_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price_cents INTEGER NOT NULL CHECK (price_cents > 0)
);
CREATE TABLE orders (
    order_id INTEGER PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
    ordered_on TEXT NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('web', 'mobile', 'store')),
    status TEXT NOT NULL CHECK (status IN ('completed', 'cancelled', 'refunded'))
);
CREATE TABLE order_items (
    order_id INTEGER NOT NULL REFERENCES orders(order_id),
    product_id INTEGER NOT NULL REFERENCES products(product_id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents > 0),
    PRIMARY KEY (order_id, product_id)
);
CREATE INDEX idx_orders_date_status ON orders(ordered_on, status);
CREATE INDEX idx_orders_customer_date ON orders(customer_id, ordered_on);
CREATE INDEX idx_items_product ON order_items(product_id);

-- One row per completed order, avoiding double-counting order-level metrics.
CREATE VIEW completed_orders AS
SELECT o.order_id, o.customer_id, o.ordered_on, o.channel,
       SUM(i.quantity * i.unit_price_cents) AS revenue_cents
FROM orders o JOIN order_items i ON i.order_id = o.order_id
WHERE o.status = 'completed'
GROUP BY o.order_id, o.customer_id, o.ordered_on, o.channel;
