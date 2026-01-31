-- Recalculate Forecasted Finish based on SPI
-- Formula: Forecasted Finish = Start Date + (Total Duration / SPI)
-- Where SPI = Actual Progress / Planned Progress

-- For records where planned_progress > 0.5%
UPDATE daily_metrics
SET forecasted_finish = DATE_ADD('2025-08-03', INTERVAL 
  ROUND(549 / (actual_progress / planned_progress)) DAY)
WHERE planned_progress > 0.5;

-- For records where planned_progress <= 0.5% (too early to forecast)
-- Keep original finish date as forecast
UPDATE daily_metrics
SET forecasted_finish = '2027-02-02'
WHERE planned_progress <= 0.5;

-- Show sample results
SELECT 
  data_date,
  ROUND(planned_progress, 2) as planned_pct,
  ROUND(actual_progress, 2) as actual_pct,
  ROUND(actual_progress / planned_progress, 2) as SPI,
  forecasted_finish,
  DATEDIFF(forecasted_finish, '2027-02-02') as delay_days
FROM daily_metrics
WHERE data_date IN ('2025-08-03', '2025-09-01', '2025-10-18', '2026-01-23')
ORDER BY data_date;
