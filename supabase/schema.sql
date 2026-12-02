-- =========================================================================
-- SRMS - Sample Room Monitoring & Auto-Planning System
-- Complete Database Schema for Supabase (PostgreSQL 15+)
-- =========================================================================
-- Cara pakai:
-- 1. Buka Supabase Dashboard -> SQL Editor -> New Query
-- 2. Copy-paste seluruh isi file ini lalu klik Run
-- 3. Semua 16 tabel, index, trigger updated_at, dan proteksi RLS siap digunakan
-- =========================================================================

-- Trigger helper untuk auto-update kolom updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. buyers
CREATE TABLE IF NOT EXISTS public.buyers (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  brand_code VARCHAR(50) NOT NULL,
  country VARCHAR(100),
  contact_person VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. sample_types
CREATE TABLE IF NOT EXISTS public.sample_types (
  id VARCHAR(50) PRIMARY KEY,
  type_code VARCHAR(50) NOT NULL UNIQUE,
  type_name VARCHAR(100) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. sizes
CREATE TABLE IF NOT EXISTS public.sizes (
  id VARCHAR(50) PRIMARY KEY,
  size_name VARCHAR(50) NOT NULL UNIQUE,
  category VARCHAR(50) DEFAULT 'STANDARD',
  sort_order INTEGER DEFAULT 0,
  description VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. product_items
CREATE TABLE IF NOT EXISTS public.product_items (
  id VARCHAR(50) PRIMARY KEY,
  item_code VARCHAR(50) NOT NULL UNIQUE,
  item_name VARCHAR(100) NOT NULL,
  category VARCHAR(50) DEFAULT 'BOTTOM',
  description VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 5. company_holidays
CREATE TABLE IF NOT EXISTS public.company_holidays (
  id VARCHAR(50) PRIMARY KEY,
  holiday_date DATE NOT NULL UNIQUE,
  description VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 6. master_defect_areas
CREATE TABLE IF NOT EXISTS public.master_defect_areas (
  id VARCHAR(50) PRIMARY KEY,
  area_name VARCHAR(100) NOT NULL UNIQUE,
  category VARCHAR(50) DEFAULT 'GENERAL',
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 7. master_defect_types
CREATE TABLE IF NOT EXISTS public.master_defect_types (
  id VARCHAR(50) PRIMARY KEY,
  defect_name VARCHAR(150) NOT NULL UNIQUE,
  category VARCHAR(50) DEFAULT 'SEWING',
  default_severity VARCHAR(20) DEFAULT 'MINOR',
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 8. operators
CREATE TABLE IF NOT EXISTS public.operators (
  id VARCHAR(50) PRIMARY KEY,
  operator_id VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  skill_level VARCHAR(50) DEFAULT 'INTERMEDIATE',
  specialties JSONB DEFAULT '[]'::jsonb,
  is_available BOOLEAN DEFAULT TRUE,
  daily_capacity_minutes INTEGER DEFAULT 480,
  current_active_task VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 9. sample_orders (Header Sample Order)
CREATE TABLE IF NOT EXISTS public.sample_orders (
  sample_id VARCHAR(50) PRIMARY KEY,
  buyer VARCHAR(255) NOT NULL,
  buyer_id VARCHAR(50) REFERENCES public.buyers(id) ON DELETE SET NULL,
  received_sr_date DATE NOT NULL DEFAULT CURRENT_DATE,
  season VARCHAR(80),
  style VARCHAR(100) NOT NULL,
  model VARCHAR(100) NOT NULL,
  size VARCHAR(50) NOT NULL,
  status_sample VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
  color VARCHAR(100) NOT NULL,
  qty INTEGER NOT NULL DEFAULT 1,
  print_embro BOOLEAN NOT NULL DEFAULT FALSE,
  washing BOOLEAN NOT NULL DEFAULT FALSE,
  bounding BOOLEAN NOT NULL DEFAULT FALSE,
  product_item VARCHAR(100) DEFAULT 'PANT',
  sample_type VARCHAR(50) DEFAULT '1ST_FIT',
  md_priority_level INTEGER DEFAULT 2,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  created_by VARCHAR(50) DEFAULT 'system',
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 10. sample_order_details (Detail Tracking, Auto-Planning & Hold/Cancel)
CREATE TABLE IF NOT EXISTS public.sample_order_details (
  id SERIAL PRIMARY KEY,
  sample_id VARCHAR(50) NOT NULL UNIQUE REFERENCES public.sample_orders(sample_id) ON DELETE CASCADE,
  date_fabric_received DATE,
  date_trims_received DATE,
  date_embro_print_send TIMESTAMPTZ,
  date_embro_print_received TIMESTAMPTZ,
  date_washing_send TIMESTAMPTZ,
  date_washing_received TIMESTAMPTZ,
  date_bounding_send TIMESTAMPTZ,
  date_bounding_received TIMESTAMPTZ,
  plan_pattern_ready DATE,
  date_actual_pattern_ready DATE,
  plan_cutting DATE,
  date_actual_cutting TIMESTAMPTZ,
  plan_sewing_start DATE,
  actual_sewing_start TIMESTAMPTZ,
  plan_sewing_finish DATE,
  actual_sewing_finish TIMESTAMPTZ,
  plan_washing_send DATE,
  plan_washing_receive DATE,
  actual_submit DATE,

  -- Planning & Leadtime
  plan_qc_date DATE,
  actual_qc_date TIMESTAMPTZ,
  actual_qc_completed TIMESTAMPTZ,
  actual_complete DATE,
  plan_delivery_date DATE,
  target_submit_due_date DATE,
  revised_target_date DATE,
  x_fty_date DATE,
  pcd_date DATE,
  pld_date DATE,
  trim_status VARCHAR(50) DEFAULT 'NOT_RECEIVED',
  trim_notes TEXT,

  -- Hold & Cancel Buyer Tracking
  hold_reason TEXT,
  hold_date TIMESTAMPTZ,
  cancel_reason TEXT,
  cancel_date TIMESTAMPTZ,
  previous_stage VARCHAR(50),

  -- Operator & Capacity Planning
  operator_name VARCHAR(255),
  operator_count INTEGER DEFAULT 0,
  operator_assignments JSONB DEFAULT '[]'::jsonb,
  is_bulk_process BOOLEAN DEFAULT FALSE,
  md_lead_time_days INTEGER DEFAULT 10,
  target_productivity_per_op_day NUMERIC(5,2) DEFAULT 1.50,
  allocated_operators INTEGER DEFAULT 1,
  calculated_require_days INTEGER DEFAULT 1,
  planned_start_date DATE,
  estimated_finish_date DATE,
  pcd_risk_status VARCHAR(50) DEFAULT 'SAFE_ON_TIME',
  sewing_operators INTEGER DEFAULT 1,
  sewing_productivity NUMERIC(5,2) DEFAULT 1.50,
  sewing_lead_time_days INTEGER DEFAULT 4,
  use_custom_sewing BOOLEAN DEFAULT FALSE,
  setting_start_date DATE,

  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  created_by VARCHAR(50) DEFAULT 'system',
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 11. pre_production_orders
CREATE TABLE IF NOT EXISTS public.pre_production_orders (
  id VARCHAR(60) PRIMARY KEY,
  buyer VARCHAR(150) NOT NULL,
  division VARCHAR(100),
  season VARCHAR(80),
  style_number VARCHAR(120),
  product VARCHAR(100),
  po_number VARCHAR(120) NOT NULL,
  description TEXT,
  wash_type VARCHAR(100),
  order_qty INTEGER NOT NULL DEFAULT 0,
  x_fty_date VARCHAR(50),
  pp_sample_status VARCHAR(50) DEFAULT 'PENDING',
  fabric_status VARCHAR(50) DEFAULT 'IN_PROGRESS',
  trims_status VARCHAR(50) DEFAULT 'IN_PROGRESS',
  notes TEXT,
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 12. qc_inspections
CREATE TABLE IF NOT EXISTS public.qc_inspections (
  inspection_id VARCHAR(50) PRIMARY KEY,
  sample_id VARCHAR(50) NOT NULL REFERENCES public.sample_orders(sample_id) ON DELETE CASCADE,
  inspector_name VARCHAR(255) NOT NULL,
  inspected_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  result VARCHAR(50) NOT NULL,
  notes TEXT,
  actual_measurement_file_url TEXT,
  actual_measurement_file_name VARCHAR(255),
  actual_measurement_file_type VARCHAR(50),
  actual_measurement_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 13. qc_defects
CREATE TABLE IF NOT EXISTS public.qc_defects (
  defect_id VARCHAR(50) PRIMARY KEY,
  inspection_id VARCHAR(50) NOT NULL REFERENCES public.qc_inspections(inspection_id) ON DELETE CASCADE,
  area VARCHAR(100) NOT NULL,
  defect_type VARCHAR(150) NOT NULL,
  severity VARCHAR(50) DEFAULT 'MINOR',
  photo_url TEXT,
  responsible_operator_id VARCHAR(50),
  responsible_operator_name VARCHAR(255),
  remarks TEXT
);

-- 14. qc_measurement_issues
CREATE TABLE IF NOT EXISTS public.qc_measurement_issues (
  issue_id VARCHAR(50) PRIMARY KEY,
  inspection_id VARCHAR(50) NOT NULL REFERENCES public.qc_inspections(inspection_id) ON DELETE CASCADE,
  point_of_measure VARCHAR(255) NOT NULL,
  standard_spec NUMERIC(6,2) NOT NULL,
  actual_spec NUMERIC(6,2) NOT NULL,
  tolerance_plus NUMERIC(6,2) DEFAULT 0.50,
  tolerance_minus NUMERIC(6,2) DEFAULT -0.50,
  deviation NUMERIC(6,2) NOT NULL,
  is_out_of_spec BOOLEAN DEFAULT FALSE
);

-- 15. buyer_feedbacks
CREATE TABLE IF NOT EXISTS public.buyer_feedbacks (
  feedback_id VARCHAR(50) PRIMARY KEY,
  sample_id VARCHAR(50) NOT NULL REFERENCES public.sample_orders(sample_id) ON DELETE CASCADE,
  feedback_date DATE DEFAULT CURRENT_DATE,
  reviewer_name VARCHAR(255) NOT NULL,
  decision VARCHAR(50) NOT NULL DEFAULT 'APPROVED',
  rejection_category VARCHAR(50),
  buyer_comments TEXT NOT NULL,
  specific_measurements_failed JSONB DEFAULT '[]'::jsonb,
  requires_resample BOOLEAN DEFAULT FALSE,
  next_suggested_sample_type VARCHAR(50),
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 16. scan_logs
CREATE TABLE IF NOT EXISTS public.scan_logs (
  scan_id VARCHAR(50) PRIMARY KEY,
  sample_id VARCHAR(50) NOT NULL REFERENCES public.sample_orders(sample_id) ON DELETE CASCADE,
  stage VARCHAR(50) NOT NULL,
  operator_ids JSONB DEFAULT '[]'::jsonb,
  scanned_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  notes TEXT
);

-- =========================================================================
-- Indexes
-- =========================================================================
CREATE INDEX IF NOT EXISTS idx_sample_status ON public.sample_orders(status_sample);
CREATE INDEX IF NOT EXISTS idx_sample_buyer ON public.sample_orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_detail_pcd ON public.sample_order_details(pcd_date);
CREATE INDEX IF NOT EXISTS idx_detail_submit_target ON public.sample_order_details(target_submit_due_date);
CREATE INDEX IF NOT EXISTS idx_pp_buyer ON public.pre_production_orders(buyer);
CREATE INDEX IF NOT EXISTS idx_pp_style ON public.pre_production_orders(style_number);
CREATE INDEX IF NOT EXISTS idx_pp_po ON public.pre_production_orders(po_number);
CREATE INDEX IF NOT EXISTS idx_pp_x_fty ON public.pre_production_orders(x_fty_date);
CREATE INDEX IF NOT EXISTS idx_feedback_sample ON public.buyer_feedbacks(sample_id);
CREATE INDEX IF NOT EXISTS idx_scan_sample ON public.scan_logs(sample_id);
CREATE INDEX IF NOT EXISTS idx_scan_stage ON public.scan_logs(stage);

-- =========================================================================
-- Auto-update updated_at Triggers
-- =========================================================================
DROP TRIGGER IF EXISTS trg_master_defect_areas_updated ON public.master_defect_areas;
CREATE TRIGGER trg_master_defect_areas_updated BEFORE UPDATE ON public.master_defect_areas FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_master_defect_types_updated ON public.master_defect_types;
CREATE TRIGGER trg_master_defect_types_updated BEFORE UPDATE ON public.master_defect_types FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_operators_updated ON public.operators;
CREATE TRIGGER trg_operators_updated BEFORE UPDATE ON public.operators FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_sample_orders_updated ON public.sample_orders;
CREATE TRIGGER trg_sample_orders_updated BEFORE UPDATE ON public.sample_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_sample_order_details_updated ON public.sample_order_details;
CREATE TRIGGER trg_sample_order_details_updated BEFORE UPDATE ON public.sample_order_details FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_pre_production_orders_updated ON public.pre_production_orders;
CREATE TRIGGER trg_pre_production_orders_updated BEFORE UPDATE ON public.pre_production_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_buyer_feedbacks_updated ON public.buyer_feedbacks;
CREATE TRIGGER trg_buyer_feedbacks_updated BEFORE UPDATE ON public.buyer_feedbacks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========================================================================
-- Row Level Security (RLS) - Proteksi Publik Internet
-- Mencegah akses anon langsung via Supabase REST API tanpa login.
-- Backend Vercel terhubung sebagai role postgres/authenticated via DATABASE_URL.
-- =========================================================================
DO $$
DECLARE
  tbl TEXT;
  all_tables TEXT[] := ARRAY[
    'buyers', 'sample_types', 'sizes', 'product_items', 'company_holidays',
    'master_defect_areas', 'master_defect_types', 'operators',
    'sample_orders', 'sample_order_details', 'pre_production_orders',
    'qc_inspections', 'qc_defects', 'qc_measurement_issues',
    'buyer_feedbacks', 'scan_logs'
  ];
BEGIN
  FOREACH tbl IN ARRAY all_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Allow authenticated full access" ON public.%I;', tbl);
    EXECUTE format(
      'CREATE POLICY "Allow authenticated full access" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true);',
      tbl
    );
  END LOOP;
END $$;
