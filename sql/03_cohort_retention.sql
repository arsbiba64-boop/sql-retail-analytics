-- Cohort = month of first completed purchase. Show the first six months.
WITH first_purchase AS (
    SELECT customer_id, MIN(ordered_on) AS first_date FROM completed_orders GROUP BY 1
), activity AS (
    SELECT DISTINCT customer_id, substr(ordered_on, 1, 7) AS activity_month
    FROM completed_orders
), cohorts AS (
    SELECT customer_id, substr(first_date, 1, 7) AS cohort_month FROM first_purchase
), sizes AS (
    SELECT cohort_month, COUNT(*) AS cohort_size FROM cohorts GROUP BY 1
), retention AS (
    SELECT c.cohort_month,
           (CAST(substr(a.activity_month, 1, 4) AS INTEGER) - CAST(substr(c.cohort_month, 1, 4) AS INTEGER)) * 12
           + CAST(substr(a.activity_month, 6, 2) AS INTEGER) - CAST(substr(c.cohort_month, 6, 2) AS INTEGER) AS month_number,
           COUNT(*) AS active_customers
    FROM cohorts c JOIN activity a ON a.customer_id = c.customer_id GROUP BY 1, 2
)
SELECT r.cohort_month, r.month_number, s.cohort_size, r.active_customers,
       ROUND(100.0 * r.active_customers / s.cohort_size, 2) AS retention_pct
FROM retention r JOIN sizes s USING (cohort_month)
WHERE r.month_number BETWEEN 0 AND 5 ORDER BY 1, 2;
