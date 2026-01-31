CREATE TABLE `daily_metrics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`data_date` date NOT NULL,
	`forecasted_finish` date,
	`planned_progress` decimal(7,4) NOT NULL,
	`actual_progress` decimal(7,4) NOT NULL,
	`executed_works_value` varchar(50),
	`pqi` decimal(5,2),
	`hsepi` decimal(5,2),
	`safe_man_hours` varchar(50),
	`average_manpower` varchar(50),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `daily_metrics_id` PRIMARY KEY(`id`),
	CONSTRAINT `daily_metrics_data_date_unique` UNIQUE(`data_date`)
);
