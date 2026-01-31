ALTER TABLE `dashboard_metrics` MODIFY COLUMN `revised_finish` date;--> statement-breakpoint
ALTER TABLE `dashboard_metrics` DROP COLUMN `data_date`;--> statement-breakpoint
ALTER TABLE `dashboard_metrics` DROP COLUMN `project_duration`;--> statement-breakpoint
ALTER TABLE `dashboard_metrics` DROP COLUMN `time_elapsed`;--> statement-breakpoint
ALTER TABLE `dashboard_metrics` DROP COLUMN `time_remaining`;--> statement-breakpoint
ALTER TABLE `dashboard_metrics` DROP COLUMN `delay`;--> statement-breakpoint
ALTER TABLE `dashboard_metrics` DROP COLUMN `delay_percent`;--> statement-breakpoint
ALTER TABLE `dashboard_metrics` DROP COLUMN `variance`;