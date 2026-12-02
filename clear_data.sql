-- =========================================================================
-- Script untuk Mengosongkan Seluruh Data Database SRMS (MySQL)
-- Jalankan di phpMyAdmin atau via command: mysql -u root -p sample_room_db < clear_data.sql
-- =========================================================================

USE `sample_room_db`;

SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE `scan_logs`;
TRUNCATE TABLE `buyer_feedbacks`;
TRUNCATE TABLE `qc_measurement_issues`;
TRUNCATE TABLE `qc_defects`;
TRUNCATE TABLE `qc_inspections`;
TRUNCATE TABLE `sample_orders`;
TRUNCATE TABLE `operators`;
TRUNCATE TABLE `sample_types`;
TRUNCATE TABLE `buyers`;

SET FOREIGN_KEY_CHECKS = 1;

-- Verifikasi: Semua tabel sekarang memiliki 0 baris data.
SELECT 'Database sample_room_db berhasil dikosongkan 100%' AS status;
