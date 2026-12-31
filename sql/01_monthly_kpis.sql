-- Compare adjacent calendar months. Growth is NULL if the prior month is absent.
WITH monthly AS (
    SELECT substr(ordered_on, 1, 7) AS month,
           COUNT(*) AS orders,
           COUNT(DISTINCT customer_id) AS active_customers,
           SUM(revenue_cents) AS revenue_cents
    FROM completed_orders GROUP BY 1
), comparison AS (
    SELECT *, LAG(month) OVER (ORDER BY month) AS previous_month,
           LAG(revenue_cents) OVER (ORDER BY month) AS previous_revenue
    FROM monthly
)
SELECT month, orders, active_customers,
       ROUND(revenue_cents / 100.0, 2) AS revenue,
       ROUND(revenue_cents / 100.0 / orders, 2) AS average_order_value,
       CASE WHEN previous_month = strftime('%Y-%m', date(month || '-01', '-1 month'))
            THEN ROUND(100.0 * (revenue_cents - previous_revenue) / NULLIF(previous_revenue, 0), 2)
       END AS mom_growth_pct
FROM comparison ORDER BY month;
