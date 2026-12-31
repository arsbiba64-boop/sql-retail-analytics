-- Monthly completed-order KPIs. Growth is NULL for the first month.
WITH monthly AS (
    SELECT substr(ordered_on, 1, 7) AS month,
           COUNT(*) AS orders,
           COUNT(DISTINCT customer_id) AS active_customers,
           SUM(revenue_cents) AS revenue_cents
    FROM completed_orders GROUP BY 1
), comparison AS (
    SELECT *, LAG(revenue_cents) OVER (ORDER BY month) AS previous_revenue
    FROM monthly
)
SELECT month, orders, active_customers,
       ROUND(revenue_cents / 100.0, 2) AS revenue,
       ROUND(revenue_cents / 100.0 / orders, 2) AS average_order_value,
       ROUND(100.0 * (revenue_cents - previous_revenue) / NULLIF(previous_revenue, 0), 2) AS mom_growth_pct
FROM comparison ORDER BY month;
