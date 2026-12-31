-- Compare order completion and revenue by acquisition channel.
WITH totals AS (
    SELECT channel, COUNT(*) AS all_orders,
           SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
           SUM(CASE WHEN status = 'refunded' THEN 1 ELSE 0 END) AS refunded
    FROM orders GROUP BY channel
), sales AS (
    SELECT channel, SUM(revenue_cents) AS revenue_cents
    FROM completed_orders GROUP BY channel
)
SELECT t.channel, t.all_orders, t.completed, t.refunded,
       ROUND(100.0 * t.completed / t.all_orders, 2) AS completion_pct,
       ROUND(COALESCE(s.revenue_cents, 0) / 100.0, 2) AS revenue
FROM totals t LEFT JOIN sales s USING (channel) ORDER BY revenue DESC;
