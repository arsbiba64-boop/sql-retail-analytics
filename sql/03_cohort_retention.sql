-- Return zero for inactive cohorts within the observed period, and omit future months.
WITH RECURSIVE offsets(n) AS (
    SELECT 0 UNION ALL SELECT n + 1 FROM offsets WHERE n < 5
), first_purchase AS (
    SELECT customer_id, MIN(ordered_on) AS first_date FROM completed_orders GROUP BY 1
), cohorts AS (
    SELECT customer_id, substr(first_date, 1, 7) AS cohort_month FROM first_purchase
), activity AS (
    SELECT DISTINCT customer_id, substr(ordered_on, 1, 7) AS activity_month
    FROM completed_orders
), sizes AS (
    SELECT cohort_month, COUNT(*) AS cohort_size FROM cohorts GROUP BY 1
), bounds AS (
    SELECT date(MAX(ordered_on), 'start of month') AS last_month FROM completed_orders
), grid AS (
    SELECT s.cohort_month, s.cohort_size, o.n AS month_number,
           strftime('%Y-%m', date(s.cohort_month || '-01', '+' || o.n || ' months')) AS activity_month
    FROM sizes s CROSS JOIN offsets o CROSS JOIN bounds b
    WHERE date(s.cohort_month || '-01', '+' || o.n || ' months') <= b.last_month
), active_counts AS (
    SELECT c.cohort_month, a.activity_month, COUNT(*) AS active_customers
    FROM cohorts c JOIN activity a ON a.customer_id = c.customer_id
    GROUP BY 1, 2
)
SELECT g.cohort_month, g.month_number, g.cohort_size,
       COALESCE(a.active_customers, 0) AS active_customers,
       ROUND(100.0 * COALESCE(a.active_customers, 0) / g.cohort_size, 2) AS retention_pct
FROM grid g LEFT JOIN active_counts a
  ON a.cohort_month = g.cohort_month AND a.activity_month = g.activity_month
ORDER BY g.cohort_month, g.month_number;
