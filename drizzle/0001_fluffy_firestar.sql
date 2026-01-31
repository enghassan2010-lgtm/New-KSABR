CREATE TABLE `dashboard_metrics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`data_date` date NOT NULL,
	`contract_no` varchar(100) NOT NULL,
	`project_duration` int NOT NULL,
	`time_elapsed` int NOT NULL,
	`time_remaining` int NOT NULL,
	`delay` int NOT NULL,
	`delay_percent` decimal(5,2) NOT NULL,
	`start_date` date NOT NULL,
	`original_finish` date NOT NULL,
	`revised_finish` date NOT NULL,
	`planned_progress` decimal(5,2) NOT NULL,
	`actual_progress` decimal(5,2) NOT NULL,
	`variance` decimal(5,2) NOT NULL,
	`contractor` text NOT NULL,
	`pmcm` text NOT NULL,
	`project_description` text,
	`project_control_lead` varchar(255),
	`report_time` varchar(50),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `dashboard_metrics_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `issues` (
	`id` int AUTO_INCREMENT NOT NULL,
	`issue_id` varchar(50) NOT NULL,
	`description` text NOT NULL,
	`owner` varchar(255),
	`due_date` date,
	`priority` enum('low','medium','high') NOT NULL DEFAULT 'medium',
	`status` enum('open','in_progress','on_hold','closed') NOT NULL DEFAULT 'open',
	`attachment_url` text,
	`attachment_key` text,
	`related_weekly_report_progress` int,
	`related_monthly_report_summary` text,
	`days_overdue` int DEFAULT 0,
	`is_overdue` boolean DEFAULT false,
	`created_by` int NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `issues_id` PRIMARY KEY(`id`),
	CONSTRAINT `issues_issue_id_unique` UNIQUE(`issue_id`)
);
--> statement-breakpoint
CREATE TABLE `meetings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`meeting_type` enum('hse','quality','traffic','interface','engineering','material_procurement','construction','progress','progress_recovery') NOT NULL,
	`meeting_number` int,
	`meeting_date` date NOT NULL,
	`meeting_owner` varchar(255),
	`minutes_pdf_url` text,
	`minutes_pdf_key` text,
	`notes` text,
	`status` enum('scheduled','completed','cancelled') NOT NULL DEFAULT 'scheduled',
	`uploaded_by` int NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `meetings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `progress_milestones` (
	`id` int AUTO_INCREMENT NOT NULL,
	`area_ramp_stage` varchar(255) NOT NULL,
	`planned_percent` decimal(5,2) NOT NULL,
	`actual_percent` decimal(5,2) NOT NULL,
	`variance_percent` decimal(5,2) NOT NULL,
	`remarks` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `progress_milestones_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `project_trackers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tracker_type` enum('budget','permits','traffic_diversion','clashes_interface','engineering','procurement') NOT NULL,
	`name` varchar(255) NOT NULL,
	`assignee` varchar(255),
	`status` enum('todo','in_progress','done') NOT NULL DEFAULT 'todo',
	`notes` text,
	`attachment_url` text,
	`attachment_key` text,
	`attachment_summary` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `project_trackers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `report_calendar` (
	`id` int AUTO_INCREMENT NOT NULL,
	`calendar_date` date NOT NULL,
	`has_report` boolean NOT NULL DEFAULT false,
	`report_id` int,
	`notes` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `report_calendar_id` PRIMARY KEY(`id`),
	CONSTRAINT `report_calendar_calendar_date_unique` UNIQUE(`calendar_date`)
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`report_type` enum('daily','bidaily','weekly','monthly') NOT NULL,
	`report_date` date NOT NULL,
	`day_number` int,
	`prepared_by` varchar(255),
	`pdf_url` text,
	`pdf_key` text,
	`notes` text,
	`uploaded_by` int NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `reports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('admin','viewer') NOT NULL DEFAULT 'viewer';