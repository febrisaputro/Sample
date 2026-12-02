-- =========================================================================
-- Sample Room Monitoring & Auto-Planning System (SRMS) - Database Schema
-- Database: PostgreSQL
-- =========================================================================

-- 1. Create Tables
CREATE TABLE IF NOT EXISTS buyers (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    brand_code VARCHAR(50) NOT NULL,
    country VARCHAR(100),
    contact_person VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS operators (
    id VARCHAR(50) PRIMARY KEY,
    operator_id VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    skill_level VARCHAR(50) DEFAULT 'INTERMEDIATE',
    specialties TEXT[], -- Array of strings
    is_available BOOLEAN DEFAULT TRUE,
    daily_capacity_minutes INTEGER DEFAULT 480,
    current_active_task VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sample_orders (
    id VARCHAR(50) PRIMARY KEY,
    sample_id VARCHAR(50) UNIQUE NOT NULL,
    parent_sample_id VARCHAR(50),
    revision_round INTEGER DEFAULT 1,
    buyer_id VARCHAR(50) REFERENCES buyers(id) ON DELETE SET NULL,
    buyer_name VARCHAR(255) NOT NULL,
    style VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    color VARCHAR(100) NOT NULL,
    size VARCHAR(50) NOT NULL,
    qty INTEGER NOT NULL DEFAULT 1,
    sample_type VARCHAR(50) NOT NULL DEFAULT '1ST_FIT',
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    md_priority_level INTEGER NOT NULL DEFAULT 3,
    received_sr DATE NOT NULL,
    has_print_embro BOOLEAN DEFAULT FALSE,
    has_washing BOOLEAN DEFAULT FALSE,
    
    -- Material Readiness
    is_marker_received BOOLEAN DEFAULT FALSE,
    actual_marker_received TIMESTAMP WITH TIME ZONE,
    is_pattern_received BOOLEAN DEFAULT FALSE,
    actual_pattern_received TIMESTAMP WITH TIME ZONE,
    is_fabric_received BOOLEAN DEFAULT FALSE,
    received_fabric TIMESTAMP WITH TIME ZONE,
    trim_status VARCHAR(50) DEFAULT 'NOT_RECEIVED',
    received_trim TIMESTAMP WITH TIME ZONE,
    trim_notes TEXT,

    -- Production Tracking
    actual_cutting TIMESTAMP WITH TIME ZONE,
    actual_send_print_embro TIMESTAMP WITH TIME ZONE,
    actual_receive_print_embro TIMESTAMP WITH TIME ZONE,
    actual_sewing_start TIMESTAMP WITH TIME ZONE,
    actual_sewing_finish TIMESTAMP WITH TIME ZONE,
    actual_send_washing TIMESTAMP WITH TIME ZONE,
    actual_receive_washing TIMESTAMP WITH TIME ZONE,
    actual_qc_completed TIMESTAMP WITH TIME ZONE,
    operator_count INTEGER DEFAULT 0,
    operator_assignments JSONB DEFAULT '[]'::jsonb,

    -- Planning & PCD Targets
    pcd_date DATE,
    md_lead_time_days INTEGER DEFAULT 14,
    target_submit_due_date DATE,
    target_productivity_per_op_day NUMERIC(5,2) DEFAULT 2.0,
    allocated_operators INTEGER DEFAULT 1,
    calculated_require_days INTEGER DEFAULT 1,
    planned_start_date DATE,
    estimated_finish_date DATE,
    pcd_risk_status VARCHAR(50) DEFAULT 'SAFE_ON_TIME',

    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS qc_inspections (
    inspection_id VARCHAR(50) PRIMARY KEY,
    sample_id VARCHAR(50) NOT NULL REFERENCES sample_orders(sample_id) ON DELETE CASCADE,
    inspector_name VARCHAR(255) NOT NULL,
    inspected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    result VARCHAR(50) NOT NULL, -- PASS, PASS_WITH_MINOR_TOUCHUP, REWORK, REJECT
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS qc_defects (
    defect_id VARCHAR(50) PRIMARY KEY,
    inspection_id VARCHAR(50) NOT NULL REFERENCES qc_inspections(inspection_id) ON DELETE CASCADE,
    area VARCHAR(50) NOT NULL,
    defect_type VARCHAR(50) NOT NULL,
    severity VARCHAR(50) DEFAULT 'MINOR',
    photo_url TEXT,
    responsible_operator_id VARCHAR(50),
    responsible_operator_name VARCHAR(255),
    remarks TEXT
);

CREATE TABLE IF NOT EXISTS qc_measurement_issues (
    issue_id VARCHAR(50) PRIMARY KEY,
    inspection_id VARCHAR(50) NOT NULL REFERENCES qc_inspections(inspection_id) ON DELETE CASCADE,
    point_of_measure VARCHAR(255) NOT NULL,
    standard_spec NUMERIC(6,2) NOT NULL,
    actual_spec NUMERIC(6,2) NOT NULL,
    tolerance_plus NUMERIC(6,2) DEFAULT 0.5,
    tolerance_minus NUMERIC(6,2) DEFAULT -0.5,
    deviation NUMERIC(6,2) NOT NULL,
    is_out_of_spec BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS buyer_feedbacks (
    feedback_id VARCHAR(50) PRIMARY KEY,
    sample_id VARCHAR(50) NOT NULL REFERENCES sample_orders(sample_id) ON DELETE CASCADE,
    feedback_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    reviewer_name VARCHAR(255) NOT NULL,
    decision VARCHAR(50) NOT NULL, -- APPROVED, REJECTED, REVISE_AND_RESUBMIT
    rejection_category VARCHAR(50), -- WORKMANSHIP_ISSUE, MEASUREMENT_ISSUE, BUYER_CHANGE_REQUEST
    buyer_comments TEXT NOT NULL,
    specific_measurements_failed TEXT[],
    requires_resample BOOLEAN DEFAULT FALSE,
    next_suggested_sample_type VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS scan_logs (
    scan_id VARCHAR(50) PRIMARY KEY,
    sample_id VARCHAR(50) NOT NULL REFERENCES sample_orders(sample_id) ON DELETE CASCADE,
    stage VARCHAR(50) NOT NULL,
    operator_ids TEXT[],
    scanned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    notes TEXT
);

-- Indexes for ultra fast query performance
CREATE INDEX IF NOT EXISTS idx_sample_status ON sample_orders(status);
CREATE INDEX IF NOT EXISTS idx_sample_buyer ON sample_orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_sample_pcd ON sample_orders(pcd_date);
CREATE INDEX IF NOT EXISTS idx_sample_submit_target ON sample_orders(target_submit_due_date);
