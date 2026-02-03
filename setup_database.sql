-- KSABR Platform Database Setup Script
-- Run this in phpMyAdmin SQL tab

-- Create tables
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
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `daily_metrics_id` PRIMARY KEY(`id`),
	CONSTRAINT `daily_metrics_data_date_unique` UNIQUE(`data_date`)
);

CREATE TABLE `dashboard_metrics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_no` varchar(100) NOT NULL,
	`start_date` date NOT NULL,
	`original_finish` date NOT NULL,
	`contract_value` varchar(50) DEFAULT '192504483',
	`contractor` text NOT NULL,
	`pmcm` text NOT NULL,
	`pm` varchar(255),
	`project_control_lead` varchar(255),
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `dashboard_metrics_id` PRIMARY KEY(`id`)
);

CREATE TABLE `issues` (
	`id` int AUTO_INCREMENT NOT NULL,
	`issue_id` varchar(50) NOT NULL,
	`description` text NOT NULL,
	`owner` varchar(255),
	`due_date` date,
	`priority` enum('low','medium','high') NOT NULL DEFAULT 'medium',
	`issue_status` enum('open','in_progress','on_hold','closed') NOT NULL DEFAULT 'open',
	`attachment_url` text,
	`attachment_key` text,
	`related_weekly_report_progress` int,
	`related_monthly_report_summary` text,
	`days_overdue` int DEFAULT 0,
	`is_overdue` boolean DEFAULT false,
	`created_by` int NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `issues_id` PRIMARY KEY(`id`),
	CONSTRAINT `issues_issue_id_unique` UNIQUE(`issue_id`)
);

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
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `meetings_id` PRIMARY KEY(`id`)
);

CREATE TABLE `progress_milestones` (
	`id` int AUTO_INCREMENT NOT NULL,
	`area_ramp_stage` varchar(255) NOT NULL,
	`planned_percent` decimal(5,2) NOT NULL,
	`actual_percent` decimal(5,2) NOT NULL,
	`variance_percent` decimal(5,2) NOT NULL,
	`remarks` text,
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `progress_milestones_id` PRIMARY KEY(`id`)
);

CREATE TABLE `project_trackers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tracker_type` enum('budget','permits','traffic_diversion','clashes_interface','engineering','procurement') NOT NULL,
	`name` varchar(255) NOT NULL,
	`assignee` varchar(255),
	`tracker_status` enum('todo','in_progress','done') NOT NULL DEFAULT 'todo',
	`notes` text,
	`attachment_url` text,
	`attachment_key` text,
	`attachment_summary` text,
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `project_trackers_id` PRIMARY KEY(`id`)
);

CREATE TABLE `report_calendar` (
	`id` int AUTO_INCREMENT NOT NULL,
	`calendar_date` date NOT NULL,
	`has_report` boolean NOT NULL DEFAULT false,
	`report_id` int,
	`notes` text,
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `report_calendar_id` PRIMARY KEY(`id`),
	CONSTRAINT `report_calendar_calendar_date_unique` UNIQUE(`calendar_date`)
);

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
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `reports_id` PRIMARY KEY(`id`)
);

CREATE TABLE `user_registration_requests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`full_name` varchar(255) NOT NULL,
	`email` varchar(320) NOT NULL,
	`organization` varchar(255),
	`position` varchar(255),
	`reason` text,
	`request_status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`reviewed_by` int,
	`reviewed_at` timestamp,
	`rejection_reason` text,
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_registration_requests_id` PRIMARY KEY(`id`)
);

CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64),
	`username` varchar(100),
	`password` varchar(255),
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('admin','viewer') NOT NULL DEFAULT 'viewer',
	`status` enum('pending','approved','rejected','suspended') NOT NULL DEFAULT 'approved',
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`),
	CONSTRAINT `users_username_unique` UNIQUE(`username`)
);

-- Insert admin user (password: Xaccah@123)
INSERT INTO `users` (`username`, `password`, `email`, `name`, `role`, `status`, `loginMethod`) 
VALUES ('hassan', '$2b$10$u5j33zRBmQ0cL.04tlWPmu/QJOs6Z5gYPnFcnpYXtzRf8ipJpBSxy', 'eng.hassan2010@hotmail.com', 'Hassan', 'admin', 'approved', 'credentials');

-- Insert dashboard metrics
INSERT INTO `dashboard_metrics` (`contract_no`, `start_date`, `original_finish`, `contract_value`, `contractor`, `pmcm`, `pm`, `project_control_lead`)
VALUES ('20250708140', '2025-08-03', '2027-02-02', '192504483', 'SHADE Corporation Ltd', 'IDS_G3_Team (1)', 'Mr. Claudiu Birta', 'Hassan Mohamed');

-- Insert sample daily metric
INSERT INTO `daily_metrics` (`data_date`, `forecasted_finish`, `planned_progress`, `actual_progress`, `executed_works_value`, `pqi`, `hsepi`, `safe_man_hours`, `average_manpower`)
VALUES ('2026-02-01', '2027-04-21', 24.94, 30.00, '24244027', 96.70, 97.50, '268880', '179');
