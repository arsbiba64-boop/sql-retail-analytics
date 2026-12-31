-- RFM-style segmentation as of the day after the final completed order.
WITH cutoff AS (
    SELECT date(MAX(ordered_on), '+1 day') AS as_of FROM completed_orders
), customer_metrics AS (
    SELECT customer_id, MAX(ordered_on) AS last_purchase,
           COUNT(*) AS frequency, SUM(revenue_cents) AS monetary_cents
    FROM completed_orders GROUP BY 1
), segmented AS (
    SELECT m.*, CAST(julianday(c.as_of) - julianday(m.last_purchase) AS INTEGER) AS recency_days,
           CASE WHEN julianday(c.as_of) - julianday(m.last_purchase) > 90 THEN 'at_risk'
                WHEN m.frequency >= 4 AND m.monetary_cents >= 20000 THEN 'loyal'
                WHEN m.frequency = 1 THEN 'one_time'
                ELSE 'regular' END AS segment
    FROM customer_metrics m CROSS JOIN cutoff c
)
SELECT segment, COUNT(*) AS customers, ROUND(AVG(recency_days), 1) AS avg_recency_days,
       ROUND(SUM(monetary_cents) / 100.0, 2) AS revenue
FROM segmented GROUP BY segment ORDER BY revenue DESC;
