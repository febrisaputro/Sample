-- =========================================================================
-- Sample Room Monitoring & Auto-Planning System (SRMS)
-- Database Schema for MySQL 5.7+ / MySQL 8.0+ / MariaDB
-- =========================================================================

CREATE DATABASE IF NOT EXISTS `sample_room_db` 
CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE `sample_room_db`;

-- 1. Table: buyers
CREATE TABLE IF NOT EXISTS `buyers` (
    `id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `name` VARCHAR(255) NOT NULL,
    `brand_code` VARCHAR(50) NOT NULL,
    `country` VARCHAR(100) NULL,
    `contact_person` VARCHAR(100) NULL,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Table: sample_types (Master Jenis Sample)
CREATE TABLE IF NOT EXISTS `sample_types` (
    `id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `type_code` VARCHAR(50) NOT NULL UNIQUE,
    `type_name` VARCHAR(100) NOT NULL,
    `description` TEXT NULL,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Table: sizes (Master Jenis Size / Ukuran)
CREATE TABLE IF NOT EXISTS `sizes` (
    `id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `size_name` VARCHAR(50) NOT NULL UNIQUE,
    `category` VARCHAR(50) DEFAULT 'STANDARD',
    `sort_order` INT DEFAULT 0,
    `description` VARCHAR(255) NULL,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Table: product_items (Master Item / Product Garment)
CREATE TABLE IF NOT EXISTS `product_items` (
    `id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `item_code` VARCHAR(50) NOT NULL UNIQUE,
    `item_name` VARCHAR(100) NOT NULL,
    `category` VARCHAR(50) DEFAULT 'BOTTOM',
    `description` VARCHAR(255) NULL,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Table: company_holidays (Master Hari Libur Pabrik & Nasional)
CREATE TABLE IF NOT EXISTS `company_holidays` (
    `id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `holiday_date` DATE NOT NULL UNIQUE,
    `description` VARCHAR(255) NOT NULL,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Table: operators
CREATE TABLE IF NOT EXISTS `operators` (
    `id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `operator_id` VARCHAR(50) NOT NULL UNIQUE,
    `name` VARCHAR(255) NOT NULL,
    `skill_level` VARCHAR(50) DEFAULT 'INTERMEDIATE',
    `specialties` JSON NULL, -- Array of string specialties (e.g. ["PROTO", "FIT/QR", "SMS"])
    `is_available` BOOLEAN DEFAULT TRUE,
    `daily_capacity_minutes` INT DEFAULT 480,
    `current_active_task` VARCHAR(50) NULL,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Table A: sample_orders (Header Sample Order)
CREATE TABLE IF NOT EXISTS `sample_orders` (
    `sample_id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `buyer` VARCHAR(255) NOT NULL,
    `buyer_id` VARCHAR(50) NULL,
    `received_sr_date` DATE NOT NULL,
    `season` VARCHAR(80) NULL,
    `style` VARCHAR(100) NOT NULL,
    `model` VARCHAR(100) NOT NULL,
    `size` VARCHAR(50) NOT NULL,
    `status_sample` VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    `color` VARCHAR(100) NOT NULL,
    `qty` INT NOT NULL DEFAULT 1,
    `print_embro` BOOLEAN NOT NULL DEFAULT FALSE,
    `washing` BOOLEAN NOT NULL DEFAULT FALSE,
    `bounding` BOOLEAN NOT NULL DEFAULT FALSE,
    `product_item` VARCHAR(100) DEFAULT 'PANT',
    `sample_type` VARCHAR(50) DEFAULT '1ST_FIT',
    `md_priority_level` INT DEFAULT 2,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `created_by` VARCHAR(50) DEFAULT 'system',
    `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_sample_status` (`status_sample`),
    INDEX `idx_sample_buyer` (`buyer_id`),
    CONSTRAINT `fk_sample_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `buyers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Table B: sample_order_details (Detail Tracking & Planning Milestones)
CREATE TABLE IF NOT EXISTS `sample_order_details` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `sample_id` VARCHAR(50) NOT NULL UNIQUE,
    `date_fabric_received` DATE NULL,
    `date_trims_received` DATE NULL,
    `date_embro_print_send` DATETIME NULL,
    `date_embro_print_received` DATETIME NULL,
    `date_washing_send` DATETIME NULL,
    `date_washing_received` DATETIME NULL,
    `date_bounding_send` DATETIME NULL,
    `date_bounding_received` DATETIME NULL,
    `plan_pattern_ready` DATE NULL,
    `date_actual_pattern_ready` DATE NULL,
    `plan_cutting` DATE NULL,
    `date_actual_cutting` DATETIME NULL,
    `plan_sewing_start` DATE NULL,
    `actual_sewing_start` DATETIME NULL,
    `plan_sewing_finish` DATE NULL,
    `actual_sewing_finish` DATETIME NULL,
    `plan_washing_send` DATE NULL,
    `plan_washing_receive` DATE NULL,
    `actual_submit` DATE NULL,
    
    -- Planning & Leadtime additions
    `plan_qc_date` DATE NULL,
    `actual_qc_date` DATETIME NULL,
    `actual_qc_completed` DATETIME NULL,
    `actual_complete` DATE NULL,
    `plan_delivery_date` DATE NULL,
    `target_submit_due_date` DATE NULL,
    `revised_target_date` DATE NULL,
    `x_fty_date` DATE NULL,
    `pcd_date` DATE NULL,
    `pld_date` DATE NULL,
    `trim_status` VARCHAR(50) DEFAULT 'NOT_RECEIVED',
    `trim_notes` TEXT NULL,
    `operator_name` VARCHAR(255) NULL,
    `operator_count` INT DEFAULT 0,
    `operator_assignments` JSON NULL,
    `is_bulk_process` BOOLEAN DEFAULT FALSE,
    `md_lead_time_days` INT DEFAULT 10,
    `target_productivity_per_op_day` DECIMAL(5,2) DEFAULT 1.50,
    `allocated_operators` INT DEFAULT 1,
    `calculated_require_days` INT DEFAULT 1,
    `planned_start_date` DATE NULL,
    `estimated_finish_date` DATE NULL,
    `pcd_risk_status` VARCHAR(50) DEFAULT 'SAFE_ON_TIME',
    `sewing_operators` INT DEFAULT 1,
    `sewing_productivity` DECIMAL(5,2) DEFAULT 1.50,
    `sewing_lead_time_days` INT DEFAULT 4,
    `use_custom_sewing` BOOLEAN DEFAULT FALSE,
    `setting_start_date` DATE NULL,
    
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `created_by` VARCHAR(50) DEFAULT 'system',
    `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_detail_sample` FOREIGN KEY (`sample_id`) REFERENCES `sample_orders` (`sample_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Table: qc_inspections
CREATE TABLE IF NOT EXISTS `qc_inspections` (
    `inspection_id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `sample_id` VARCHAR(50) NOT NULL,
    `inspector_name` VARCHAR(255) NOT NULL,
    `inspected_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `result` VARCHAR(50) NOT NULL, -- PASS, PASS_WITH_MINOR_TOUCHUP, REWORK, REJECT
    `notes` TEXT NULL,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_qc_sample` FOREIGN KEY (`sample_id`) REFERENCES `sample_orders` (`sample_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Table: qc_defects
CREATE TABLE IF NOT EXISTS `qc_defects` (
    `defect_id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `inspection_id` VARCHAR(50) NOT NULL,
    `area` VARCHAR(50) NOT NULL,
    `defect_type` VARCHAR(50) NOT NULL,
    `severity` VARCHAR(50) DEFAULT 'MINOR',
    `photo_url` TEXT NULL,
    `responsible_operator_id` VARCHAR(50) NULL,
    `responsible_operator_name` VARCHAR(255) NULL,
    `remarks` TEXT NULL,
    CONSTRAINT `fk_defect_inspection` FOREIGN KEY (`inspection_id`) REFERENCES `qc_inspections` (`inspection_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Table: qc_measurement_issues (Point of Measure / POM Deviations)
CREATE TABLE IF NOT EXISTS `qc_measurement_issues` (
    `issue_id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `inspection_id` VARCHAR(50) NOT NULL,
    `point_of_measure` VARCHAR(255) NOT NULL,
    `standard_spec` DECIMAL(6,2) NOT NULL,
    `actual_spec` DECIMAL(6,2) NOT NULL,
    `tolerance_plus` DECIMAL(6,2) DEFAULT 0.50,
    `tolerance_minus` DECIMAL(6,2) DEFAULT -0.50,
    `deviation` DECIMAL(6,2) NOT NULL,
    `is_out_of_spec` BOOLEAN DEFAULT FALSE,
    CONSTRAINT `fk_meas_inspection` FOREIGN KEY (`inspection_id`) REFERENCES `qc_inspections` (`inspection_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Table: buyer_feedbacks
CREATE TABLE IF NOT EXISTS `buyer_feedbacks` (
    `feedback_id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `sample_id` VARCHAR(50) NOT NULL,
    `feedback_date` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `reviewer_name` VARCHAR(255) NOT NULL,
    `decision` VARCHAR(50) NOT NULL, -- APPROVED, REJECTED, REVISE_AND_RESUBMIT
    `rejection_category` VARCHAR(50) NULL,
    `buyer_comments` TEXT NOT NULL,
    `specific_measurements_failed` JSON NULL,
    `requires_resample` BOOLEAN DEFAULT FALSE,
    `next_suggested_sample_type` VARCHAR(50) NULL,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_feedback_sample` FOREIGN KEY (`sample_id`) REFERENCES `sample_orders` (`sample_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Table: scan_logs (Barcode & Phone Camera Event Trail)
CREATE TABLE IF NOT EXISTS `scan_logs` (
    `scan_id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `sample_id` VARCHAR(50) NOT NULL,
    `stage` VARCHAR(50) NOT NULL,
    `operator_ids` JSON NULL,
    `scanned_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `notes` TEXT NULL,
    INDEX `idx_scan_sample` (`sample_id`),
    INDEX `idx_scan_stage` (`stage`),
    CONSTRAINT `fk_scan_sample` FOREIGN KEY (`sample_id`) REFERENCES `sample_orders` (`sample_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


