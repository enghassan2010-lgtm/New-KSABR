-- Migration: Clean up dashboard_metrics table
-- Remove dynamic columns that should come from daily_metrics
-- Add pm (Project Manager) column

-- Step 1: Add pm column if it doesn't exist
ALTER TABLE dashboard_metrics ADD COLUMN IF NOT EXISTS pm VARCHAR(255);

-- Step 2: Update pm with current value (from existing data if any)
UPDATE dashboard_metrics SET pm = 'Mr. Claudiu Birta' WHERE pm IS NULL;

-- Step 3: Drop dynamic columns that should come from daily_metrics
ALTER TABLE dashboard_metrics DROP COLUMN IF EXISTS forecasted_finish;
ALTER TABLE dashboard_metrics DROP COLUMN IF EXISTS planned_progress;
ALTER TABLE dashboard_metrics DROP COLUMN IF EXISTS actual_progress;
ALTER TABLE dashboard_metrics DROP COLUMN IF EXISTS executed_works_value;
ALTER TABLE dashboard_metrics DROP COLUMN IF EXISTS pqi;
ALTER TABLE dashboard_metrics DROP COLUMN IF EXISTS hsepi;
ALTER TABLE dashboard_metrics DROP COLUMN IF EXISTS safe_man_hours;
ALTER TABLE dashboard_metrics DROP COLUMN IF EXISTS average_manpower;
ALTER TABLE dashboard_metrics DROP COLUMN IF EXISTS report_time;
ALTER TABLE dashboard_metrics DROP COLUMN IF EXISTS project_description;

-- Verify the final structure
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'dashboard_metrics' 
ORDER BY ordinal_position;
