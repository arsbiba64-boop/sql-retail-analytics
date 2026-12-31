-- Rank categories by revenue within each calendar month, preserving ties.
WITH category_sales AS (
    SELECT substr(o.ordered_on, 1, 7) AS month, p.category,
           SUM(i.quantity * i.unit_price_cents) AS revenue_cents,
           SUM(i.quantity) AS units
    FROM orders o JOIN order_items i ON i.order_id = o.order_id
    JOIN products p ON p.product_id = i.product_id
    WHERE o.status = 'completed' GROUP BY 1, 2
), ranked AS (
    SELECT *, DENSE_RANK() OVER (PARTITION BY month ORDER BY revenue_cents DESC) AS sales_rank
    FROM category_sales
)
SELECT month, category, units, ROUND(revenue_cents / 100.0, 2) AS revenue, sales_rank
FROM ranked WHERE sales_rank <= 3 ORDER BY month, sales_rank, category;
