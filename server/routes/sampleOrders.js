import express from 'express';
import { query, isPostgres, boolParam } from '../db.js';
import {
  formatDateKey,
  calculateSampleSchedule,
  calculateFleetSampleSchedules,
  isSamplePendingSubmit,
  getEffectiveOperatorCapacity,
  extractSampleOperatorNames
} from '../../src/utils/workingDays.js';

const router = express.Router();

// Helper to ensure both sample_orders (Table A) and sample_order_details (Table B) exist
let sampleTablesChecked = false;
async function ensureSampleOrderColumns() {
  if (sampleTablesChecked) return;
  try {
    if (isPostgres) {
      await query(`
        CREATE TABLE IF NOT EXISTS sample_orders (
          sample_id VARCHAR(50) PRIMARY KEY,
          buyer VARCHAR(255) NOT NULL,
          buyer_id VARCHAR(50),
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
      `);

      await query(`
        CREATE TABLE IF NOT EXISTS sample_order_details (
          id SERIAL PRIMARY KEY,
          sample_id VARCHAR(50) NOT NULL UNIQUE REFERENCES sample_orders(sample_id) ON DELETE CASCADE,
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
          hold_reason TEXT,
          hold_date TIMESTAMPTZ,
          cancel_reason TEXT,
          cancel_date TIMESTAMPTZ,
          previous_stage VARCHAR(50),
          operator_name VARCHAR(255),
          operator_count INTEGER DEFAULT 0,
          operator_assignments JSONB DEFAULT '[]'::jsonb,
          is_bulk_process BOOLEAN DEFAULT FALSE,
          md_lead_time_days INTEGER DEFAULT 10,
          target_productivity_per_op_day NUMERIC(5,2) DEFAULT 0.80,
          allocated_operators INTEGER DEFAULT 1,
          calculated_require_days INTEGER DEFAULT 1,
          planned_start_date DATE,
          estimated_finish_date DATE,
          pcd_risk_status VARCHAR(50) DEFAULT 'SAFE_ON_TIME',
          sewing_operators INTEGER DEFAULT 1,
          sewing_productivity NUMERIC(5,2) DEFAULT 0.80,
          sewing_lead_time_days INTEGER DEFAULT 4,
          use_custom_sewing BOOLEAN DEFAULT FALSE,
          setting_start_date DATE,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          created_by VARCHAR(50) DEFAULT 'system',
          updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await query(`
        ALTER TABLE sample_orders
          ADD COLUMN IF NOT EXISTS product_item VARCHAR(100) DEFAULT 'PANT',
          ADD COLUMN IF NOT EXISTS sample_type VARCHAR(50) DEFAULT '1ST_FIT',
          ADD COLUMN IF NOT EXISTS md_priority_level INTEGER DEFAULT 2;
      `).catch(() => {});

      await query(`
        ALTER TABLE sample_order_details
          ADD COLUMN IF NOT EXISTS plan_washing_send DATE,
          ADD COLUMN IF NOT EXISTS plan_washing_receive DATE,
          ADD COLUMN IF NOT EXISTS setting_start_date DATE,
          ADD COLUMN IF NOT EXISTS hold_reason TEXT,
          ADD COLUMN IF NOT EXISTS hold_date TIMESTAMPTZ,
          ADD COLUMN IF NOT EXISTS cancel_reason TEXT,
          ADD COLUMN IF NOT EXISTS cancel_date TIMESTAMPTZ,
          ADD COLUMN IF NOT EXISTS previous_stage VARCHAR(50);
      `).catch(() => {});

      await query(`
        ALTER TABLE sample_order_details
          ALTER COLUMN target_productivity_per_op_day SET DEFAULT 0.80,
          ALTER COLUMN sewing_productivity SET DEFAULT 0.80;
      `).catch(() => {});

      await query(`
        UPDATE sample_order_details
        SET sewing_productivity = 0.80,
            target_productivity_per_op_day = 0.80
        WHERE COALESCE(use_custom_sewing, FALSE) = FALSE
          AND (sewing_productivity IS NULL OR sewing_productivity = 1.50);
      `).catch(() => {});

      sampleTablesChecked = true;
      return;
    }

    // 1. Table A: sample_orders (MySQL)
    await query(`
      CREATE TABLE IF NOT EXISTS \`sample_orders\` (
        \`sample_id\` VARCHAR(50) NOT NULL PRIMARY KEY,
        \`buyer\` VARCHAR(255) NOT NULL,
        \`buyer_id\` VARCHAR(50) NULL,
        \`received_sr_date\` DATE NOT NULL,
        \`season\` VARCHAR(80) NULL,
        \`style\` VARCHAR(100) NOT NULL,
        \`model\` VARCHAR(100) NOT NULL,
        \`size\` VARCHAR(50) NOT NULL,
        \`status_sample\` VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
        \`color\` VARCHAR(100) NOT NULL,
        \`qty\` INT NOT NULL DEFAULT 1,
        \`print_embro\` BOOLEAN NOT NULL DEFAULT FALSE,
        \`washing\` BOOLEAN NOT NULL DEFAULT FALSE,
        \`bounding\` BOOLEAN NOT NULL DEFAULT FALSE,
        \`product_item\` VARCHAR(100) DEFAULT 'PANT',
        \`sample_type\` VARCHAR(50) DEFAULT '1ST_FIT',
        \`md_priority_level\` INT DEFAULT 2,
        \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP,
        \`created_by\` VARCHAR(50) DEFAULT 'system',
        \`updated_at\` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX \`idx_sample_status\` (\`status_sample\`),
        INDEX \`idx_sample_buyer\` (\`buyer_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 2. Table B: sample_order_details (MySQL)
    await query(`
      CREATE TABLE IF NOT EXISTS \`sample_order_details\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`sample_id\` VARCHAR(50) NOT NULL UNIQUE,
        \`date_fabric_received\` DATE NULL,
        \`date_trims_received\` DATE NULL,
        \`date_embro_print_send\` DATETIME NULL,
        \`date_embro_print_received\` DATETIME NULL,
        \`date_washing_send\` DATETIME NULL,
        \`date_washing_received\` DATETIME NULL,
        \`date_bounding_send\` DATETIME NULL,
        \`date_bounding_received\` DATETIME NULL,
        \`plan_pattern_ready\` DATE NULL,
        \`date_actual_pattern_ready\` DATE NULL,
        \`plan_cutting\` DATE NULL,
        \`date_actual_cutting\` DATETIME NULL,
        \`plan_sewing_start\` DATE NULL,
        \`actual_sewing_start\` DATETIME NULL,
        \`plan_sewing_finish\` DATE NULL,
        \`actual_sewing_finish\` DATETIME NULL,
        \`plan_washing_send\` DATE NULL,
        \`plan_washing_receive\` DATE NULL,
        \`actual_submit\` DATE NULL,
        
        \`plan_qc_date\` DATE NULL,
        \`actual_qc_date\` DATETIME NULL,
        \`actual_qc_completed\` DATETIME NULL,
        \`actual_complete\` DATE NULL,
        \`plan_delivery_date\` DATE NULL,
        \`target_submit_due_date\` DATE NULL,
        \`revised_target_date\` DATE NULL,
        \`x_fty_date\` DATE NULL,
        \`pcd_date\` DATE NULL,
        \`pld_date\` DATE NULL,
        \`trim_status\` VARCHAR(50) DEFAULT 'NOT_RECEIVED',
        \`trim_notes\` TEXT NULL,
        \`operator_name\` VARCHAR(255) NULL,
        \`operator_count\` INT DEFAULT 0,
        \`operator_assignments\` JSON NULL,
        \`is_bulk_process\` BOOLEAN DEFAULT FALSE,
        \`md_lead_time_days\` INT DEFAULT 10,
        \`target_productivity_per_op_day\` DECIMAL(5,2) DEFAULT 0.80,
        \`allocated_operators\` INT DEFAULT 1,
        \`calculated_require_days\` INT DEFAULT 1,
        \`planned_start_date\` DATE NULL,
        \`estimated_finish_date\` DATE NULL,
        \`pcd_risk_status\` VARCHAR(50) DEFAULT 'SAFE_ON_TIME',
        \`sewing_operators\` INT DEFAULT 1,
        \`sewing_productivity\` DECIMAL(5,2) DEFAULT 0.80,
        \`sewing_lead_time_days\` INT DEFAULT 4,
        \`use_custom_sewing\` BOOLEAN DEFAULT FALSE,
        \`setting_start_date\` DATE NULL,
        
        \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP,
        \`created_by\` VARCHAR(50) DEFAULT 'system',
        \`updated_at\` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT \`fk_detail_sample\` FOREIGN KEY (\`sample_id\`) REFERENCES \`sample_orders\` (\`sample_id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Auto-migrate existing sample_order_details tables to ensure new planning & hold/cancel columns exist
    const requiredMigrations = [
      { col: 'plan_washing_send', ddl: 'ADD COLUMN `plan_washing_send` DATE NULL AFTER `actual_sewing_finish`' },
      { col: 'plan_washing_receive', ddl: 'ADD COLUMN `plan_washing_receive` DATE NULL AFTER `plan_washing_send`' },
      { col: 'setting_start_date', ddl: 'ADD COLUMN `setting_start_date` DATE NULL AFTER `use_custom_sewing`' },
      { col: 'hold_reason', ddl: 'ADD COLUMN `hold_reason` TEXT NULL AFTER `trim_notes`' },
      { col: 'hold_date', ddl: 'ADD COLUMN `hold_date` DATETIME NULL AFTER `hold_reason`' },
      { col: 'cancel_reason', ddl: 'ADD COLUMN `cancel_reason` TEXT NULL AFTER `hold_date`' },
      { col: 'cancel_date', ddl: 'ADD COLUMN `cancel_date` DATETIME NULL AFTER `cancel_reason`' },
      { col: 'previous_stage', ddl: 'ADD COLUMN `previous_stage` VARCHAR(50) NULL AFTER `cancel_date`' }
    ];

    for (const mig of requiredMigrations) {
      const existing = await query(`SHOW COLUMNS FROM \`sample_order_details\` LIKE '${mig.col}'`);
      if (!existing || existing.length === 0) {
        await query(`ALTER TABLE \`sample_order_details\` ${mig.ddl}`);
      }
    }

    sampleTablesChecked = true;
  } catch (err) {
    console.warn('[ensureSampleOrderColumns]', err.message);
  }
}

// Helper to sanitize date values (reject 'N', 'NO', '-', etc.)
function cleanDate(val) {
  if (!val && val !== 0) return null;
  if (val instanceof Date) {
    return isNaN(val.getTime()) ? null : formatDateKey(val);
  }
  const s = String(val).trim();
  if (!s || ['n', 'no', 'none', '-', 'na', 'n/a', 'null', 'undefined', 'tidak', 'nihil', 'kosong'].includes(s.toLowerCase())) return null;
  return s.split('T')[0];
}

// Helper to resolve effective stage if status_sample has a non-standard value or sample type
export function resolveEffectiveStage(row) {
  if (!row) return 'DRAFT';
  const currentStatus = (row.status_sample || '').toUpperCase();
  if (['ON_HOLD', 'CANCELLED'].includes(currentStatus)) {
    return currentStatus;
  }
  // Derive stage from actual timestamps in database
  if (row.actual_submit || row.actual_complete) return 'COMPLETED';
  if (row.actual_qc_completed || row.actual_qc_date) return 'QC';
  if (row.date_washing_received || row.date_washing_send) return 'WASHING';
  if (row.actual_sewing_start || row.actual_sewing_finish) return 'SEWING';
  if (row.date_embro_print_received || row.date_embro_print_send) return 'PRINT_EMBRO';
  if (row.date_actual_cutting) return 'CUTTING';
  if (['DRAFT', 'CUTTING', 'PRINT_EMBRO', 'SEWING', 'WASHING', 'QC', 'COMPLETED'].includes(currentStatus)) {
    return currentStatus;
  }
  return 'DRAFT';
}

// Helper to format joined sample order row into backward-compatible + spec object
function formatSampleOrder(row) {
  if (!row) return null;
  const formatDateOnly = (d) => {
    if (!d) return null;
    if (d instanceof Date && isNaN(d.getTime())) return null;
    return formatDateKey(d) || null;
  };

  const sampleId = row.sample_id;
  const receivedDate = formatDateOnly(row.received_sr_date);
  const effectiveStage = resolveEffectiveStage(row);

  // Ketentuan Material Preparation:
  // 1. Jika sudah sewing (artinya sudah potong): Pola, Marker, Kain, dan Trims = OK
  // 2. Jika sudah potong belum sewing: Pola, Marker, Kain = OK, Trims = Belum
  const isSewingActual = Boolean(row.actual_sewing_start || ['SEWING', 'WASHING', 'QC', 'COMPLETED'].includes(effectiveStage));
  const isCuttingActual = Boolean(row.date_actual_cutting || ['CUTTING', 'PRINT_EMBRO'].includes(effectiveStage) || isSewingActual);

  const isFabricRcvd = Boolean(row.date_fabric_received || isCuttingActual);
  const isPatternRcvd = Boolean(row.date_actual_pattern_ready || isCuttingActual);
  const isMarkerRcvd = Boolean(row.date_actual_cutting || isCuttingActual || isPatternRcvd);
  const effectiveTrimStatus = isSewingActual 
    ? 'RECEIVED' 
    : (row.trim_status || (row.date_trims_received ? 'RECEIVED' : 'NOT_RECEIVED'));

  return {
    ...row,
    // Table A Fields
    sample_id: sampleId,
    id: sampleId, // backward-compat alias
    buyer: row.buyer,
    buyer_name: row.buyer, // backward-compat alias
    buyer_id: row.buyer_id || null,
    received_sr_date: receivedDate,
    received_sr: receivedDate, // backward-compat alias
    season: row.season || null,
    style: row.style,
    model: row.model,
    size: row.size,
    status_sample: effectiveStage,
    status: effectiveStage, // backward-compat alias
    color: row.color,
    qty: Number(row.qty) || 1,
    print_embro: Boolean(row.print_embro),
    has_print_embro: Boolean(row.print_embro), // backward-compat alias
    washing: Boolean(row.washing),
    has_washing: Boolean(row.washing), // backward-compat alias
    bounding: Boolean(row.bounding),
    has_bounding: Boolean(row.bounding), // backward-compat alias
    product_item: row.product_item || 'PANT',
    sample_type: row.sample_type || '1ST_FIT',
    md_priority_level: Number(row.md_priority_level) || 2,
    created_at: row.created_at,
    created_by: row.created_by || 'system',

    // Table B Fields
    date_fabric_received: formatDateOnly(row.date_fabric_received),
    received_fabric: formatDateOnly(row.date_fabric_received), // backward-compat alias
    is_fabric_received: isFabricRcvd,

    date_trims_received: formatDateOnly(row.date_trims_received),
    received_trim: formatDateOnly(row.date_trims_received), // backward-compat alias
    trim_status: effectiveTrimStatus,
    trim_notes: row.trim_notes || '',

    date_embro_print_send: row.date_embro_print_send,
    actual_send_print_embro: row.date_embro_print_send, // backward-compat alias
    actual_send_embro: row.date_embro_print_send, // backward-compat alias

    date_embro_print_received: row.date_embro_print_received,
    actual_receive_print_embro: row.date_embro_print_received, // backward-compat alias
    actual_receive_embro: row.date_embro_print_received, // backward-compat alias

    date_washing_send: row.date_washing_send,
    actual_send_washing: row.date_washing_send, // backward-compat alias

    date_washing_received: row.date_washing_received,
    actual_receive_washing: row.date_washing_received, // backward-compat alias

    date_bounding_send: row.date_bounding_send,
    date_bounding_received: row.date_bounding_received,

    plan_pattern_ready: formatDateOnly(row.plan_pattern_ready),
    plan_pattern_date: formatDateOnly(row.plan_pattern_ready), // backward-compat alias

    date_actual_pattern_ready: formatDateOnly(row.date_actual_pattern_ready),
    actual_pattern_date: formatDateOnly(row.date_actual_pattern_ready), // backward-compat alias
    actual_pattern_received: formatDateOnly(row.date_actual_pattern_ready),
    is_pattern_received: isPatternRcvd,

    plan_cutting: formatDateOnly(row.plan_cutting),
    plan_cutting_date: formatDateOnly(row.plan_cutting), // backward-compat alias

    date_actual_cutting: row.date_actual_cutting,
    actual_cutting: row.date_actual_cutting, // backward-compat alias
    is_marker_received: Boolean(isCuttingActual || isPatternRcvd),
    actual_marker_received: row.date_actual_cutting || row.date_actual_pattern_ready || null,

    plan_sewing_start: formatDateOnly(row.plan_sewing_start),
    actual_sewing_start: row.actual_sewing_start,

    plan_sewing_finish: formatDateOnly(row.plan_sewing_finish),
    actual_sewing_finish: row.actual_sewing_finish,

    plan_washing_send: formatDateOnly(row.plan_washing_send),
    plan_washing_receive: formatDateOnly(row.plan_washing_receive),

    actual_submit: formatDateOnly(row.actual_submit),
    actual_sample_submit: formatDateOnly(row.actual_submit), // backward-compat alias

    // Planning and Milestone Tracking
    plan_qc_date: formatDateOnly(row.plan_qc_date),
    actual_qc_date: row.actual_qc_date,
    actual_qc_completed: row.actual_qc_completed,
    actual_complete: formatDateOnly(row.actual_complete),
    plan_delivery_date: formatDateOnly(row.plan_delivery_date),
    target_submit_due_date: formatDateOnly(row.target_submit_due_date || row.plan_delivery_date),
    revised_target_date: formatDateOnly(row.revised_target_date),
    x_fty_date: formatDateOnly(row.x_fty_date),
    pcd_date: formatDateOnly(row.pcd_date),
    pld_date: formatDateOnly(row.pld_date),

    operator_name: row.operator_name || null,
    operator_count: Number(row.operator_count) || 0,
    operator_assignments: typeof row.operator_assignments === 'string'
      ? JSON.parse(row.operator_assignments)
      : (row.operator_assignments || []),
    is_bulk_process: Boolean(row.is_bulk_process),
    md_lead_time_days: Number(row.md_lead_time_days) || 10,
    target_productivity_per_op_day: Number(row.target_productivity_per_op_day) || 0.8,
    allocated_operators: Number(row.allocated_operators) || 1,
    calculated_require_days: Number(row.calculated_require_days) || 1,
    planned_start_date: formatDateOnly(row.planned_start_date),
    estimated_finish_date: formatDateOnly(row.estimated_finish_date),
    pcd_risk_status: row.pcd_risk_status || 'SAFE_ON_TIME',
    sewing_operators: Number(row.sewing_operators) || 1,
    sewing_productivity: Number(row.sewing_productivity) || 0.8,
    sewing_lead_time_days: Number(row.sewing_lead_time_days) || 4,
    use_custom_sewing: Boolean(row.use_custom_sewing),
    setting_start_date: formatDateOnly(row.setting_start_date),

    // Hold & Cancel Buyer Tracking
    hold_reason: row.hold_reason || null,
    hold_date: row.hold_date ? new Date(row.hold_date).toISOString() : null,
    cancel_reason: row.cancel_reason || null,
    cancel_date: row.cancel_date ? new Date(row.cancel_date).toISOString() : null,
    previous_stage: row.previous_stage || null,
    is_on_hold: effectiveStage === 'ON_HOLD',
    is_cancelled: effectiveStage === 'CANCELLED'
  };
}

const SELECT_SAMPLE_ORDERS_JOIN = `
  SELECT 
    o.sample_id,
    o.buyer,
    o.buyer_id,
    o.received_sr_date,
    o.season,
    o.style,
    o.model,
    o.size,
    o.status_sample,
    o.color,
    o.qty,
    o.print_embro,
    o.washing,
    o.bounding,
    o.product_item,
    o.sample_type,
    o.md_priority_level,
    o.created_at,
    o.created_by,
    o.updated_at,
    d.date_fabric_received,
    d.date_trims_received,
    d.date_embro_print_send,
    d.date_embro_print_received,
    d.date_washing_send,
    d.date_washing_received,
    d.date_bounding_send,
    d.date_bounding_received,
    d.plan_pattern_ready,
    d.date_actual_pattern_ready,
    d.plan_cutting,
    d.date_actual_cutting,
    d.plan_sewing_start,
    d.actual_sewing_start,
    d.plan_sewing_finish,
    d.actual_sewing_finish,
    d.plan_washing_send,
    d.plan_washing_receive,
    d.actual_submit,
    d.plan_qc_date,
    d.actual_qc_date,
    d.actual_qc_completed,
    d.actual_complete,
    d.plan_delivery_date,
    d.target_submit_due_date,
    d.revised_target_date,
    d.x_fty_date,
    d.pcd_date,
    d.pld_date,
    d.trim_status,
    d.trim_notes,
    d.hold_reason,
    d.hold_date,
    d.cancel_reason,
    d.cancel_date,
    d.previous_stage,
    d.operator_name,
    d.operator_count,
    d.operator_assignments,
    d.is_bulk_process,
    d.md_lead_time_days,
    d.target_productivity_per_op_day,
    d.allocated_operators,
    d.calculated_require_days,
    d.planned_start_date,
    d.estimated_finish_date,
    d.pcd_risk_status,
    d.sewing_operators,
    d.sewing_productivity,
    d.sewing_lead_time_days,
    d.use_custom_sewing,
    d.setting_start_date
  FROM sample_orders o
  LEFT JOIN sample_order_details d ON o.sample_id = d.sample_id
`;

// Helper: Fetch live available operator capacity & company holidays from DB
async function getDbPlanningContext() {
  const [operators, holidays] = await Promise.all([
    query('SELECT operator_id, is_available FROM operators').catch(() => []),
    query('SELECT holiday_date, description FROM company_holidays').catch(() => [])
  ]);
  const maxCapacity = getEffectiveOperatorCapacity(operators);
  return { operators, holidays, maxCapacity };
}

// Helper: Fetch currently active (pending submit) sample orders from DB
async function loadActivePendingOrdersFromDb() {
  const rows = await query(
    `${SELECT_SAMPLE_ORDERS_JOIN} WHERE UPPER(COALESCE(o.status_sample, '')) NOT IN ('COMPLETED', 'CANCELLED', 'ON_HOLD')`
  );
  return rows.map(formatSampleOrder).filter(isSamplePendingSubmit);
}

// Synchronize active sample order schedules in sample_order_details with live operator availability & setting_start_date
export async function syncActiveSampleSchedulesInDb() {
  await ensureSampleOrderColumns();
  const [{ holidays, maxCapacity }, pendingOrders] = await Promise.all([
    getDbPlanningContext(),
    loadActivePendingOrdersFromDb()
  ]);

  if (pendingOrders.length === 0) return 0;

  const { schedulesMap } = calculateFleetSampleSchedules(pendingOrders, holidays, maxCapacity);
  const updatesToRun = [];

  for (const sample of pendingOrders) {
    const sched = schedulesMap[sample.sample_id];
    if (!sched) continue;

    const nextPlanQc = sched.washingReceiveDate || sched.sewingFinishDate;
    const nextSettingStart = sample.setting_start_date || sched.settingStartDate || null;
    const hasDiff =
      (sample.setting_start_date || null) !== nextSettingStart ||
      sample.plan_pattern_ready !== sched.patternDate ||
      sample.plan_cutting !== sched.cuttingDate ||
      sample.plan_sewing_start !== sched.sewingStartDate ||
      sample.plan_sewing_finish !== sched.sewingFinishDate ||
      (sample.plan_washing_send || null) !== (sched.washingSendDate || null) ||
      (sample.plan_washing_receive || null) !== (sched.washingReceiveDate || null) ||
      sample.plan_delivery_date !== sched.deliveryDate ||
      sample.planned_start_date !== sched.sewingStartDate ||
      sample.estimated_finish_date !== sched.deliveryDate ||
      sample.pcd_risk_status !== sched.riskStatus ||
      Number(sample.sewing_operators || 1) !== Number(sched.sewingOps || 1);

    if (hasDiff) {
      updatesToRun.push([
        nextSettingStart,
        sched.patternDate,
        sched.cuttingDate,
        sched.sewingStartDate,
        sched.sewingFinishDate,
        sched.washingSendDate || null,
        sched.washingReceiveDate || null,
        nextPlanQc,
        sched.deliveryDate,
        sched.sewingStartDate,
        sched.deliveryDate,
        sched.riskStatus,
        sched.sewingOps || 1,
        sched.sewingOps || 1,
        sample.sample_id
      ]);
    }
  }

  const SYNC_CONCURRENCY = 10;
  for (let i = 0; i < updatesToRun.length; i += SYNC_CONCURRENCY) {
    const chunk = updatesToRun.slice(i, i + SYNC_CONCURRENCY);
    await Promise.all(
      chunk.map((params) =>
        query(
          `UPDATE sample_order_details SET
            setting_start_date = ?,
            plan_pattern_ready = ?,
            plan_cutting = ?,
            plan_sewing_start = ?,
            plan_sewing_finish = ?,
            plan_washing_send = ?,
            plan_washing_receive = ?,
            plan_qc_date = ?,
            plan_delivery_date = ?,
            planned_start_date = ?,
            estimated_finish_date = ?,
            pcd_risk_status = ?,
            sewing_operators = ?,
            allocated_operators = ?
          WHERE sample_id = ?`,
          params
        )
      )
    );
  }

  return updatesToRun.length;
}

// GET /api/sample-orders
router.get('/', async (req, res) => {
  try {
    await ensureSampleOrderColumns();
    await syncActiveSampleSchedulesInDb().catch(err => console.warn('[syncActiveSampleSchedulesInDb]', err.message));
    const { status, buyer_id, search } = req.query;
    let sql = `${SELECT_SAMPLE_ORDERS_JOIN} WHERE 1=1`;
    const params = [];

    if (status) {
      sql += ' AND o.status_sample = ?';
      params.push(status);
    }
    if (buyer_id) {
      sql += ' AND o.buyer_id = ?';
      params.push(buyer_id);
    }
    if (search) {
      const cleanSearch = String(search).trim().slice(0, 100);
      if (cleanSearch) {
        sql += ' AND (o.sample_id LIKE ? OR o.style LIKE ? OR o.buyer LIKE ? OR o.model LIKE ?)';
        const s = `%${cleanSearch}%`;
        params.push(s, s, s, s);
      }
    }

    sql += ' ORDER BY o.created_at DESC';

    const rows = await query(sql, params);
    res.json({ success: true, data: rows.map(formatSampleOrder) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/sample-orders/:id
router.get('/:id', async (req, res) => {
  try {
    await ensureSampleOrderColumns();
    const { id } = req.params;
    const rows = await query(`${SELECT_SAMPLE_ORDERS_JOIN} WHERE o.sample_id = ?`, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Sample order not found' });
    }

    const sample = formatSampleOrder(rows[0]);
    const scanLogs = await query('SELECT * FROM scan_logs WHERE sample_id = ? ORDER BY scanned_at DESC', [sample.sample_id]);
    const qc = await query('SELECT * FROM qc_inspections WHERE sample_id = ? ORDER BY inspected_at DESC', [sample.sample_id]);

    res.json({
      success: true,
      data: {
        ...sample,
        scan_logs: scanLogs.map(s => ({
          ...s,
          operator_ids: typeof s.operator_ids === 'string' ? JSON.parse(s.operator_ids) : (s.operator_ids || [])
        })),
        qc_inspections: qc
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/sample-orders/bulk (Multi-row batch SQL agar cepat di Vercel Serverless, tanggal Plan murni dari formula leadtime)
router.post('/bulk', async (req, res) => {
  try {
    await ensureSampleOrderColumns();
    const { items, replaceExisting = false } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Daftar sample orders upload kosong' });
    }

    if (replaceExisting) {
      await query('DELETE FROM scan_logs').catch(() => {});
      await query('DELETE FROM qc_inspections').catch(() => {});
      await query('DELETE FROM buyer_feedbacks').catch(() => {});
      await query('DELETE FROM sample_order_details').catch(() => {});
      await query('DELETE FROM sample_orders');
    }

    const currentYear = new Date().getFullYear();
    const todayIso = formatDateKey(new Date());
    const baseTimestamp = Date.now();

    // Load live operator capacity, company holidays, and active DB orders for capacity-aware auto-planning
    const [{ holidays, maxCapacity }, existingPending] = await Promise.all([
      getDbPlanningContext(),
      replaceExisting ? Promise.resolve([]) : loadActivePendingOrdersFromDb()
    ]);

    const preparedBatch = items.map((data, i) => {
      const headerData = data.sample_order || data;
      const detailData = data.sample_order_detail || data;
      const sampleId = headerData.sample_id || detailData.sample_id || data.sample_id || data.id || `SMP-${currentYear}-${baseTimestamp.toString().slice(-4)}-${i + 1}`;
      const buyerName = String(headerData.buyer || data.buyer || data.buyer_name || 'General Buyer').trim();
      const buyerId = headerData.buyer_id || data.buyer_id || `BUY-${buyerName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase() || 'GEN'}`;
      const receivedSrDate = cleanDate(headerData.received_sr_date || data.received_sr_date || data.received_sr) || todayIso;
      const hasPrintEmbro = Boolean(headerData.print_embro !== undefined ? headerData.print_embro : (data.print_embro !== undefined ? data.print_embro : data.has_print_embro));
      const hasWashing = Boolean(headerData.washing !== undefined ? headerData.washing : (data.washing !== undefined ? data.washing : data.has_washing));
      const hasBounding = Boolean(headerData.bounding !== undefined ? headerData.bounding : (data.bounding !== undefined ? data.bounding : data.has_bounding));
      const qtyVal = Math.max(1, Number(headerData.qty || data.qty) || 1);
      const priorityVal = Number(headerData.md_priority_level || data.md_priority_level) || 2;
      const statusVal = String(headerData.status_sample || data.status_sample || data.status || 'DRAFT').trim().slice(0, 50);
      const rawSampleType = String(headerData.sample_type || data.sample_type || '').trim();
      const sampleTypeVal = (rawSampleType ? rawSampleType.replace(/\s+/g, '_').toUpperCase() : '1ST_FIT').slice(0, 50);
      const productItemVal = String(headerData.product_item || data.product_item || 'PANT').trim().toUpperCase().slice(0, 50) || 'PANT';
      const actualSubmitVal = cleanDate(detailData.actual_submit || data.actual_submit || data.actual_sample_submit);
      const actualCompleteVal = cleanDate(detailData.actual_complete || data.actual_complete);
      const actualSewingStartVal = cleanDate(detailData.actual_sewing_start || data.actual_sewing_start);
      const settingStartDate =
        cleanDate(detailData.setting_start_date !== undefined ? detailData.setting_start_date : data.setting_start_date) ||
        actualSewingStartVal;
      const extractedOps = extractSampleOperatorNames({
        operator_name: detailData.operator_name || data.operator_name,
        operator_assignments: detailData.operator_assignments || data.operator_assignments
      });
      const explicitTargetDue = cleanDate(
        detailData.target_submit_due_date ||
        data.target_submit_due_date ||
        detailData.revised_target_date ||
        data.revised_target_date
      );
      const pcdDateVal = cleanDate(detailData.pcd_date || data.pcd_date);
      const sewingOpsVal = Number(detailData.sewing_operators || data.sewing_operators) || Math.max(1, extractedOps.count);
      const sewingProdVal = Number(detailData.sewing_productivity || data.sewing_productivity) || 0.8;
      const sewingLeadDaysVal = Number(detailData.sewing_lead_time_days || data.sewing_lead_time_days) || 4;
      const useCustomSewingVal = Boolean(detailData.use_custom_sewing || data.use_custom_sewing);

      const mockOrder = {
        sample_id: sampleId,
        received_sr_date: receivedSrDate,
        qty: qtyVal,
        washing: hasWashing,
        has_washing: hasWashing,
        md_priority_level: priorityVal,
        status_sample: statusVal,
        status: statusVal,
        actual_sewing_start: actualSewingStartVal,
        actual_submit: actualSubmitVal,
        actual_complete: actualCompleteVal,
        setting_start_date: settingStartDate,
        operator_name: extractedOps.names.join(', ') || null,
        operator_assignments: extractedOps.assignments,
        target_submit_due_date: explicitTargetDue,
        pcd_date: pcdDateVal,
        sewing_operators: sewingOpsVal,
        sewing_productivity: sewingProdVal,
        sewing_lead_time_days: sewingLeadDaysVal,
        use_custom_sewing: useCustomSewingVal,
        created_at: new Date(baseTimestamp + i).toISOString()
      };

      return {
        data,
        headerData,
        detailData,
        sampleId,
        buyerName,
        buyerId,
        receivedSrDate,
        hasPrintEmbro,
        hasWashing,
        hasBounding,
        qtyVal,
        priorityVal,
        statusVal,
        sampleTypeVal,
        productItemVal,
        actualSubmitVal,
        actualCompleteVal,
        actualSewingStartVal,
        settingStartDate,
        explicitTargetDue,
        pcdDateVal,
        sewingOpsVal,
        sewingProdVal,
        sewingLeadDaysVal,
        useCustomSewingVal,
        mockOrder
      };
    });

    const incomingIdSet = new Set(preparedBatch.map(item => item.sampleId));
    const fleetInput = [
      ...existingPending.filter(s => !incomingIdSet.has(s.sample_id)),
      ...preparedBatch.map(item => item.mockOrder)
    ];
    const { schedulesMap } = calculateFleetSampleSchedules(fleetInput, holidays, maxCapacity);

    const buildPlaceholders = (rowCount, colCount) => {
      const single = `(${Array(colCount).fill('?').join(', ')})`;
      return Array(rowCount).fill(single).join(', ');
    };

    // 1. Batch upsert unique Buyers (1 query)
    const uniqueBuyersMap = new Map();
    for (const item of preparedBatch) {
      if (item.buyerId && item.buyerName && !uniqueBuyersMap.has(item.buyerId)) {
        uniqueBuyersMap.set(item.buyerId, {
          id: item.buyerId,
          name: item.buyerName,
          brand_code: item.buyerName.slice(0, 5).toUpperCase()
        });
      }
    }
    const uniqueBuyers = Array.from(uniqueBuyersMap.values());
    if (uniqueBuyers.length > 0) {
      const buyerParams = uniqueBuyers.flatMap(b => [b.id, b.name, b.brand_code]);
      const buyerSql = isPostgres
        ? `INSERT INTO buyers (id, name, brand_code) VALUES ${buildPlaceholders(uniqueBuyers.length, 3)} ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name`
        : `INSERT INTO buyers (id, name, brand_code) VALUES ${buildPlaceholders(uniqueBuyers.length, 3)} ON DUPLICATE KEY UPDATE name = VALUES(name)`;
      await query(buyerSql, buyerParams).catch(err => console.warn('[Bulk buyers upsert]', err.message));
    }

    // 2. Batch insert unique Sample Types (1 query)
    const uniqueTypes = Array.from(new Set(preparedBatch.map(item => item.sampleTypeVal).filter(Boolean)));
    if (uniqueTypes.length > 0) {
      const typeParams = uniqueTypes.flatMap((typeCode, idx) => [
        `ST-${typeCode.replace(/[^A-Z0-9]/g, '').slice(0, 16) || 'TYPE'}-${baseTimestamp.toString().slice(-4)}-${idx + 1}`,
        typeCode,
        typeCode.replace(/_/g, ' ')
      ]);
      const typeSql = isPostgres
        ? `INSERT INTO sample_types (id, type_code, type_name) VALUES ${buildPlaceholders(uniqueTypes.length, 3)} ON CONFLICT DO NOTHING`
        : `INSERT IGNORE INTO sample_types (id, type_code, type_name) VALUES ${buildPlaceholders(uniqueTypes.length, 3)}`;
      await query(typeSql, typeParams).catch(err => console.warn('[Bulk sample_types upsert]', err.message));
    }

    // 3. Batch insert unique Product Items (1 query)
    const uniqueItems = Array.from(new Set(preparedBatch.map(item => item.productItemVal).filter(Boolean)));
    if (uniqueItems.length > 0) {
      const itemParams = uniqueItems.flatMap((itemCode, idx) => [
        `ITM-${itemCode.replace(/[^A-Z0-9]/g, '').slice(0, 16) || 'ITEM'}-${baseTimestamp.toString().slice(-4)}-${idx + 1}`,
        itemCode,
        itemCode.replace(/_/g, ' ')
      ]);
      const itemSql = isPostgres
        ? `INSERT INTO product_items (id, item_code, item_name) VALUES ${buildPlaceholders(uniqueItems.length, 3)} ON CONFLICT DO NOTHING`
        : `INSERT IGNORE INTO product_items (id, item_code, item_name) VALUES ${buildPlaceholders(uniqueItems.length, 3)}`;
      await query(itemSql, itemParams).catch(err => console.warn('[Bulk product_items upsert]', err.message));
    }

    // 4. Prepare Table A (sample_orders), Table B (sample_order_details), and Scan Logs rows
    const headerRowArrays = [];
    const detailRowArrays = [];
    const scanLogRowArrays = [];

    for (let i = 0; i < preparedBatch.length; i++) {
      const {
        data,
        headerData,
        detailData,
        sampleId,
        buyerName,
        buyerId,
        receivedSrDate,
        hasPrintEmbro,
        hasWashing,
        hasBounding,
        qtyVal,
        priorityVal,
        statusVal,
        sampleTypeVal,
        productItemVal,
        actualSubmitVal,
        actualCompleteVal,
        actualSewingStartVal,
        settingStartDate,
        explicitTargetDue,
        pcdDateVal,
        sewingOpsVal,
        sewingProdVal,
        sewingLeadDaysVal,
        useCustomSewingVal,
        mockOrder
      } = preparedBatch[i];

      const sched = schedulesMap[sampleId] || calculateSampleSchedule(mockOrder, holidays);

      // Seluruh tanggal Plan dihitung murni oleh formula leadtime sistem (tidak mengambil Plan dari Excel)
      const planPatternReady = sched.patternDate;
      const planCutting = sched.cuttingDate;
      const planSewingStart = sched.sewingStartDate;
      const planSewingFinish = sched.sewingFinishDate;
      const planWashingSend = sched.washingSendDate || null;
      const planWashingReceive = sched.washingReceiveDate || null;
      const planQcDate = planWashingReceive || planSewingFinish;
      const planDeliveryDate = sched.deliveryDate;
      const finalTargetSubmitDue = explicitTargetDue || planDeliveryDate;
      const finalRiskStatus = sched.riskStatus;

      headerRowArrays.push([
        sampleId,
        buyerName,
        buyerId,
        receivedSrDate,
        headerData.season || data.season ? String(headerData.season || data.season).trim().slice(0, 80) : null,
        String(headerData.style || data.style || 'UNKNOWN').trim().slice(0, 100),
        String(headerData.model || data.model || headerData.style || data.style || 'STD-01').trim().slice(0, 100),
        String(headerData.size || data.size || 'M').trim().slice(0, 50),
        statusVal,
        String(headerData.color || data.color || 'STANDARD').trim().slice(0, 100),
        qtyVal,
        boolParam(hasPrintEmbro),
        boolParam(hasWashing),
        boolParam(hasBounding),
        productItemVal,
        sampleTypeVal,
        priorityVal,
        headerData.created_by || data.created_by || 'upload'
      ]);

      const fabricDate = cleanDate(detailData.date_fabric_received || data.date_fabric_received || data.received_fabric);
      const isFabricReceived = Boolean(detailData.is_fabric_received || data.is_fabric_received || fabricDate);
      const finalFabricDate = fabricDate || (isFabricReceived ? receivedSrDate : null);

      const trimDate = cleanDate(detailData.date_trims_received || data.date_trims_received || data.received_trim);
      const trimStatus = detailData.trim_status || data.trim_status || (trimDate ? 'RECEIVED' : 'NOT_RECEIVED');
      const finalTrimDate = trimDate || (trimStatus === 'RECEIVED' ? receivedSrDate : null);

      detailRowArrays.push([
        sampleId,
        finalFabricDate,
        finalTrimDate,
        cleanDate(detailData.date_embro_print_send || data.date_embro_print_send || data.actual_send_print_embro || data.actual_send_embro),
        cleanDate(detailData.date_embro_print_received || data.date_embro_print_received || data.actual_receive_print_embro || data.actual_receive_embro),
        cleanDate(detailData.date_washing_send || data.date_washing_send || data.actual_send_washing),
        cleanDate(detailData.date_washing_received || data.date_washing_received || data.actual_receive_washing),
        cleanDate(detailData.date_bounding_send || data.date_bounding_send),
        cleanDate(detailData.date_bounding_received || data.date_bounding_received),
        planPatternReady,
        cleanDate(detailData.date_actual_pattern_ready || data.date_actual_pattern_ready || data.actual_pattern_date),
        planCutting,
        cleanDate(detailData.date_actual_cutting || data.date_actual_cutting || data.actual_cutting),
        planSewingStart,
        actualSewingStartVal,
        planSewingFinish,
        cleanDate(detailData.actual_sewing_finish || data.actual_sewing_finish),
        planWashingSend,
        planWashingReceive,
        actualSubmitVal,
        planQcDate,
        cleanDate(detailData.actual_qc_date || data.actual_qc_date),
        cleanDate(detailData.actual_qc_completed || data.actual_qc_completed),
        actualCompleteVal,
        planDeliveryDate,
        finalTargetSubmitDue,
        cleanDate(detailData.revised_target_date || data.revised_target_date),
        cleanDate(detailData.x_fty_date || data.x_fty_date),
        pcdDateVal,
        cleanDate(detailData.pld_date || data.pld_date),
        trimStatus,
        detailData.trim_notes || data.trim_notes || '',
        mockOrder.operator_name || null,
        mockOrder.operator_assignments.length,
        JSON.stringify(mockOrder.operator_assignments),
        boolParam(detailData.is_bulk_process || data.is_bulk_process),
        Number(detailData.md_lead_time_days || data.md_lead_time_days) || 10,
        Number(detailData.target_productivity_per_op_day || data.target_productivity_per_op_day) || 0.8,
        sched.sewingOps || Number(detailData.allocated_operators || data.allocated_operators) || 1,
        sched.sewingDurationDays || Number(detailData.calculated_require_days || data.calculated_require_days) || 1,
        planSewingStart || todayIso,
        planDeliveryDate || todayIso,
        finalRiskStatus,
        useCustomSewingVal ? sewingOpsVal : sched.sewingOps,
        sewingProdVal,
        sched.sewingDurationDays || sewingLeadDaysVal,
        boolParam(useCustomSewingVal),
        settingStartDate,
        detailData.created_by || data.created_by || 'upload'
      ]);

      scanLogRowArrays.push([
        `SCN-${baseTimestamp.toString().slice(-6)}-${i + 1}`,
        sampleId,
        statusVal,
        '[]',
        'Sample order terdaftar via Excel Import ke Sample Room.'
      ]);
    }

    // 5. Execute chunked multi-row batch INSERTs (40 rows per query -> ~9 queries for 120 rows)
    const CHUNK_SIZE = 40;
    for (let start = 0; start < preparedBatch.length; start += CHUNK_SIZE) {
      const hChunk = headerRowArrays.slice(start, start + CHUNK_SIZE);
      const dChunk = detailRowArrays.slice(start, start + CHUNK_SIZE);
      const lChunk = scanLogRowArrays.slice(start, start + CHUNK_SIZE);

      const sqlHeaderBatch = isPostgres ? `
        INSERT INTO sample_orders (
          sample_id, buyer, buyer_id, received_sr_date, season, style, model, size,
          status_sample, color, qty, print_embro, washing, bounding,
          product_item, sample_type, md_priority_level, created_by
        ) VALUES ${buildPlaceholders(hChunk.length, 18)}
        ON CONFLICT (sample_id) DO UPDATE SET
          buyer = EXCLUDED.buyer,
          received_sr_date = EXCLUDED.received_sr_date,
          season = EXCLUDED.season,
          style = EXCLUDED.style,
          model = EXCLUDED.model,
          size = EXCLUDED.size,
          status_sample = EXCLUDED.status_sample,
          color = EXCLUDED.color,
          qty = EXCLUDED.qty,
          print_embro = EXCLUDED.print_embro,
          washing = EXCLUDED.washing,
          bounding = EXCLUDED.bounding,
          product_item = EXCLUDED.product_item,
          sample_type = EXCLUDED.sample_type,
          md_priority_level = EXCLUDED.md_priority_level,
          updated_at = NOW()
      ` : `
        INSERT INTO sample_orders (
          sample_id, buyer, buyer_id, received_sr_date, season, style, model, size,
          status_sample, color, qty, print_embro, washing, bounding,
          product_item, sample_type, md_priority_level, created_by
        ) VALUES ${buildPlaceholders(hChunk.length, 18)}
        ON DUPLICATE KEY UPDATE
          buyer = VALUES(buyer),
          received_sr_date = VALUES(received_sr_date),
          season = VALUES(season),
          style = VALUES(style),
          model = VALUES(model),
          size = VALUES(size),
          status_sample = VALUES(status_sample),
          color = VALUES(color),
          qty = VALUES(qty),
          print_embro = VALUES(print_embro),
          washing = VALUES(washing),
          bounding = VALUES(bounding),
          product_item = VALUES(product_item),
          sample_type = VALUES(sample_type),
          md_priority_level = VALUES(md_priority_level),
          updated_at = NOW()
      `;

      await query(sqlHeaderBatch, hChunk.flat());

      const sqlDetailsBatch = isPostgres ? `
        INSERT INTO sample_order_details (
          sample_id, date_fabric_received, date_trims_received,
          date_embro_print_send, date_embro_print_received,
          date_washing_send, date_washing_received,
          date_bounding_send, date_bounding_received,
          plan_pattern_ready, date_actual_pattern_ready,
          plan_cutting, date_actual_cutting,
          plan_sewing_start, actual_sewing_start,
          plan_sewing_finish, actual_sewing_finish,
          plan_washing_send, plan_washing_receive,
          actual_submit,
          plan_qc_date, actual_qc_date, actual_qc_completed, actual_complete,
          plan_delivery_date, target_submit_due_date, revised_target_date,
          x_fty_date, pcd_date, pld_date,
          trim_status, trim_notes, operator_name, operator_count, operator_assignments,
          is_bulk_process, md_lead_time_days, target_productivity_per_op_day,
          allocated_operators, calculated_require_days, planned_start_date, estimated_finish_date,
          pcd_risk_status, sewing_operators, sewing_productivity, sewing_lead_time_days, use_custom_sewing,
          setting_start_date, created_by
        ) VALUES ${buildPlaceholders(dChunk.length, 49)}
        ON CONFLICT (sample_id) DO UPDATE SET
          date_fabric_received = EXCLUDED.date_fabric_received,
          date_trims_received = EXCLUDED.date_trims_received,
          date_embro_print_send = EXCLUDED.date_embro_print_send,
          date_embro_print_received = EXCLUDED.date_embro_print_received,
          date_washing_send = EXCLUDED.date_washing_send,
          date_washing_received = EXCLUDED.date_washing_received,
          date_bounding_send = EXCLUDED.date_bounding_send,
          date_bounding_received = EXCLUDED.date_bounding_received,
          plan_pattern_ready = EXCLUDED.plan_pattern_ready,
          date_actual_pattern_ready = EXCLUDED.date_actual_pattern_ready,
          plan_cutting = EXCLUDED.plan_cutting,
          date_actual_cutting = EXCLUDED.date_actual_cutting,
          plan_sewing_start = EXCLUDED.plan_sewing_start,
          actual_sewing_start = EXCLUDED.actual_sewing_start,
          plan_sewing_finish = EXCLUDED.plan_sewing_finish,
          actual_sewing_finish = EXCLUDED.actual_sewing_finish,
          plan_washing_send = EXCLUDED.plan_washing_send,
          plan_washing_receive = EXCLUDED.plan_washing_receive,
          actual_submit = EXCLUDED.actual_submit,
          plan_qc_date = EXCLUDED.plan_qc_date,
          actual_complete = EXCLUDED.actual_complete,
          actual_qc_completed = EXCLUDED.actual_qc_completed,
          plan_delivery_date = EXCLUDED.plan_delivery_date,
          planned_start_date = EXCLUDED.planned_start_date,
          estimated_finish_date = EXCLUDED.estimated_finish_date,
          pcd_risk_status = EXCLUDED.pcd_risk_status,
          setting_start_date = EXCLUDED.setting_start_date,
          operator_name = EXCLUDED.operator_name,
          operator_count = EXCLUDED.operator_count,
          operator_assignments = EXCLUDED.operator_assignments,
          sewing_operators = EXCLUDED.sewing_operators,
          allocated_operators = EXCLUDED.allocated_operators,
          updated_at = NOW()
      ` : `
        INSERT INTO sample_order_details (
          sample_id, date_fabric_received, date_trims_received,
          date_embro_print_send, date_embro_print_received,
          date_washing_send, date_washing_received,
          date_bounding_send, date_bounding_received,
          plan_pattern_ready, date_actual_pattern_ready,
          plan_cutting, date_actual_cutting,
          plan_sewing_start, actual_sewing_start,
          plan_sewing_finish, actual_sewing_finish,
          plan_washing_send, plan_washing_receive,
          actual_submit,
          plan_qc_date, actual_qc_date, actual_qc_completed, actual_complete,
          plan_delivery_date, target_submit_due_date, revised_target_date,
          x_fty_date, pcd_date, pld_date,
          trim_status, trim_notes, operator_name, operator_count, operator_assignments,
          is_bulk_process, md_lead_time_days, target_productivity_per_op_day,
          allocated_operators, calculated_require_days, planned_start_date, estimated_finish_date,
          pcd_risk_status, sewing_operators, sewing_productivity, sewing_lead_time_days, use_custom_sewing,
          setting_start_date, created_by
        ) VALUES ${buildPlaceholders(dChunk.length, 49)}
        ON DUPLICATE KEY UPDATE
          date_fabric_received = VALUES(date_fabric_received),
          date_trims_received = VALUES(date_trims_received),
          date_embro_print_send = VALUES(date_embro_print_send),
          date_embro_print_received = VALUES(date_embro_print_received),
          date_washing_send = VALUES(date_washing_send),
          date_washing_received = VALUES(date_washing_received),
          date_bounding_send = VALUES(date_bounding_send),
          date_bounding_received = VALUES(date_bounding_received),
          plan_pattern_ready = VALUES(plan_pattern_ready),
          date_actual_pattern_ready = VALUES(date_actual_pattern_ready),
          plan_cutting = VALUES(plan_cutting),
          date_actual_cutting = VALUES(date_actual_cutting),
          plan_sewing_start = VALUES(plan_sewing_start),
          actual_sewing_start = VALUES(actual_sewing_start),
          plan_sewing_finish = VALUES(plan_sewing_finish),
          actual_sewing_finish = VALUES(actual_sewing_finish),
          plan_washing_send = VALUES(plan_washing_send),
          plan_washing_receive = VALUES(plan_washing_receive),
          actual_submit = VALUES(actual_submit),
          plan_qc_date = VALUES(plan_qc_date),
          actual_complete = VALUES(actual_complete),
          actual_qc_completed = VALUES(actual_qc_completed),
          plan_delivery_date = VALUES(plan_delivery_date),
          planned_start_date = VALUES(planned_start_date),
          estimated_finish_date = VALUES(estimated_finish_date),
          pcd_risk_status = VALUES(pcd_risk_status),
          setting_start_date = VALUES(setting_start_date),
          operator_name = VALUES(operator_name),
          operator_count = VALUES(operator_count),
          operator_assignments = VALUES(operator_assignments),
          sewing_operators = VALUES(sewing_operators),
          allocated_operators = VALUES(allocated_operators),
          updated_at = NOW()
      `;

      await query(sqlDetailsBatch, dChunk.flat());

      const sqlLogsBatch = isPostgres
        ? `INSERT INTO scan_logs (scan_id, sample_id, stage, operator_ids, notes) VALUES ${buildPlaceholders(lChunk.length, 5)} ON CONFLICT DO NOTHING`
        : `INSERT IGNORE INTO scan_logs (scan_id, sample_id, stage, operator_ids, notes) VALUES ${buildPlaceholders(lChunk.length, 5)}`;
      await query(sqlLogsBatch, lChunk.flat()).catch(() => {});
    }

    if (!replaceExisting && existingPending.length > 0) {
      await syncActiveSampleSchedulesInDb().catch(() => {});
    }

    res.json({
      success: true,
      message: replaceExisting
        ? `Data lama dikosongkan dan ${preparedBatch.length} sample order berhasil disimpan ke 2 tabel (Plan dihitung otomatis oleh formula leadtime).`
        : `Berhasil memproses upload & menyimpan ${preparedBatch.length} sample order ke 2 tabel (sample_orders & sample_order_details).`,
      inserted_count: preparedBatch.length,
      replaced_existing: Boolean(replaceExisting),
      tables: {
        sample_orders: preparedBatch.length,
        sample_order_details: preparedBatch.length
      }
    });
  } catch (err) {
    console.error('[Error bulk sample orders]:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/sample-orders (Tambah 1 sample order baru secara manual)
router.post('/', async (req, res) => {
  try {
    await ensureSampleOrderColumns();
    const data = req.body;
    const headerData = data.sample_order || data;
    const detailData = data.sample_order_detail || data;
    const currentYear = new Date().getFullYear();
    const todayIso = formatDateKey(new Date());
    const sampleId = headerData.sample_id || detailData.sample_id || data.sample_id || data.id || `SMP-${currentYear}-${Date.now().toString().slice(-4)}`;
    const buyerName = headerData.buyer || data.buyer || data.buyer_name || 'General Buyer';
    const buyerId = headerData.buyer_id || data.buyer_id || `BUY-${buyerName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase()}`;

    // Ensure buyer registered if buyer_name exists
    if (buyerName) {
      const buyerUpsertSql = isPostgres
        ? 'INSERT INTO buyers (id, name, brand_code) VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name'
        : 'INSERT INTO buyers (id, name, brand_code) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name)';
      await query(buyerUpsertSql, [buyerId, buyerName, buyerName.slice(0, 5).toUpperCase()]).catch(() => {});
    }

    const receivedSrDate = cleanDate(headerData.received_sr_date || data.received_sr_date || data.received_sr) || todayIso;
    const hasPrintEmbro = Boolean(headerData.print_embro !== undefined ? headerData.print_embro : (data.print_embro !== undefined ? data.print_embro : data.has_print_embro));
    const hasWashing = Boolean(headerData.washing !== undefined ? headerData.washing : (data.washing !== undefined ? data.washing : data.has_washing));
    const hasBounding = Boolean(headerData.bounding !== undefined ? headerData.bounding : (data.bounding !== undefined ? data.bounding : data.has_bounding));
    const qtyVal = Math.max(1, Number(headerData.qty || data.qty) || 1);
    const priorityVal = Number(headerData.md_priority_level || data.md_priority_level) || 2;
    const statusVal = headerData.status_sample || data.status_sample || data.status || 'DRAFT';
    const settingStartDate = cleanDate(detailData.setting_start_date !== undefined ? detailData.setting_start_date : data.setting_start_date);
    const explicitTargetDue = cleanDate(
      detailData.target_submit_due_date ||
      data.target_submit_due_date ||
      detailData.revised_target_date ||
      data.revised_target_date
    );
    const pcdDateVal = cleanDate(detailData.pcd_date || data.pcd_date);
    const sewingOpsVal = Number(detailData.sewing_operators || data.sewing_operators) || 1;
    const sewingProdVal = Number(detailData.sewing_productivity || data.sewing_productivity) || 0.8;
    const sewingLeadDaysVal = Number(detailData.sewing_lead_time_days || data.sewing_lead_time_days) || 4;
    const useCustomSewingVal = Boolean(detailData.use_custom_sewing || data.use_custom_sewing);

    // Compute capacity-aware auto-planning schedule considering available operators
    const [{ holidays, maxCapacity }, existingPending] = await Promise.all([
      getDbPlanningContext(),
      loadActivePendingOrdersFromDb()
    ]);

    const newMockOrder = {
      sample_id: sampleId,
      received_sr_date: receivedSrDate,
      qty: qtyVal,
      washing: hasWashing,
      has_washing: hasWashing,
      md_priority_level: priorityVal,
      status_sample: statusVal,
      status: statusVal,
      setting_start_date: settingStartDate,
      target_submit_due_date: explicitTargetDue,
      pcd_date: pcdDateVal,
      sewing_operators: sewingOpsVal,
      sewing_productivity: sewingProdVal,
      sewing_lead_time_days: sewingLeadDaysVal,
      use_custom_sewing: useCustomSewingVal,
      created_at: new Date().toISOString()
    };

    const { schedulesMap } = calculateFleetSampleSchedules(
      [...existingPending.filter(s => s.sample_id !== sampleId), newMockOrder],
      holidays,
      maxCapacity
    );
    const sched = schedulesMap[sampleId] || calculateSampleSchedule(newMockOrder, holidays);

    const planPatternReady = sched.patternDate;
    const planCutting = sched.cuttingDate;
    const planSewingStart = sched.sewingStartDate;
    const planSewingFinish = sched.sewingFinishDate;
    const planWashingSend = sched.washingSendDate || null;
    const planWashingReceive = sched.washingReceiveDate || null;
    const planDeliveryDate = sched.deliveryDate;
    const finalTargetSubmitDue = explicitTargetDue || planDeliveryDate;

    // 1. Table A: sample_orders
    const sqlHeader = `
      INSERT INTO sample_orders (
        sample_id, buyer, buyer_id, received_sr_date, season, style, model, size,
        status_sample, color, qty, print_embro, washing, bounding,
        product_item, sample_type, md_priority_level, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const headerValues = [
      sampleId,
      buyerName,
      buyerId,
      receivedSrDate,
      headerData.season || data.season || null,
      headerData.style || data.style || 'UNKNOWN',
      headerData.model || data.model || 'STD-01',
      headerData.size || data.size || 'M',
      statusVal,
      headerData.color || data.color || 'STANDARD',
      qtyVal,
      boolParam(hasPrintEmbro),
      boolParam(hasWashing),
      boolParam(hasBounding),
      headerData.product_item || data.product_item || 'PANT',
      headerData.sample_type || data.sample_type || '1ST_FIT',
      priorityVal,
      headerData.created_by || data.created_by || 'manual'
    ];

    await query(sqlHeader, headerValues);

    // 2. Table B: sample_order_details
    const fabricDate = cleanDate(detailData.date_fabric_received || data.date_fabric_received || data.received_fabric);
    const finalFabricDate = fabricDate || ((detailData.is_fabric_received || data.is_fabric_received) ? receivedSrDate : null);

    const trimDate = cleanDate(detailData.date_trims_received || data.date_trims_received || data.received_trim);
    const trimStatus = detailData.trim_status || data.trim_status || (trimDate ? 'RECEIVED' : 'NOT_RECEIVED');
    const finalTrimDate = trimDate || (trimStatus === 'RECEIVED' ? receivedSrDate : null);

    const sqlDetails = `
      INSERT INTO sample_order_details (
        sample_id, date_fabric_received, date_trims_received,
        date_embro_print_send, date_embro_print_received,
        date_washing_send, date_washing_received,
        date_bounding_send, date_bounding_received,
        plan_pattern_ready, date_actual_pattern_ready,
        plan_cutting, date_actual_cutting,
        plan_sewing_start, actual_sewing_start,
        plan_sewing_finish, actual_sewing_finish,
        plan_washing_send, plan_washing_receive,
        actual_submit,
        plan_qc_date, actual_qc_date, actual_qc_completed, actual_complete,
        plan_delivery_date, target_submit_due_date, revised_target_date,
        x_fty_date, pcd_date, pld_date,
        trim_status, trim_notes, operator_name, operator_count, operator_assignments,
        is_bulk_process, md_lead_time_days, target_productivity_per_op_day,
        allocated_operators, calculated_require_days, planned_start_date, estimated_finish_date,
        pcd_risk_status, sewing_operators, sewing_productivity, sewing_lead_time_days, use_custom_sewing,
        setting_start_date, created_by
      ) VALUES (
        ?, ?, ?,
        ?, ?,
        ?, ?,
        ?, ?,
        ?, ?,
        ?, ?,
        ?, ?,
        ?, ?,
        ?, ?,
        ?,
        ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?
      )
    `;

    const detailValues = [
      sampleId,
      finalFabricDate,
      finalTrimDate,
      cleanDate(detailData.date_embro_print_send || data.date_embro_print_send || data.actual_send_print_embro || data.actual_send_embro),
      cleanDate(detailData.date_embro_print_received || data.date_embro_print_received || data.actual_receive_print_embro || data.actual_receive_embro),
      cleanDate(detailData.date_washing_send || data.date_washing_send || data.actual_send_washing),
      cleanDate(detailData.date_washing_received || data.date_washing_received || data.actual_receive_washing),
      cleanDate(detailData.date_bounding_send || data.date_bounding_send),
      cleanDate(detailData.date_bounding_received || data.date_bounding_received),
      planPatternReady,
      cleanDate(detailData.date_actual_pattern_ready || data.date_actual_pattern_ready || data.actual_pattern_date),
      planCutting,
      cleanDate(detailData.date_actual_cutting || data.date_actual_cutting || data.actual_cutting),
      planSewingStart,
      cleanDate(detailData.actual_sewing_start || data.actual_sewing_start),
      planSewingFinish,
      cleanDate(detailData.actual_sewing_finish || data.actual_sewing_finish),
      planWashingSend,
      planWashingReceive,
      cleanDate(detailData.actual_submit || data.actual_submit || data.actual_sample_submit),
      planWashingReceive || planSewingFinish,
      cleanDate(detailData.actual_qc_date || data.actual_qc_date),
      cleanDate(detailData.actual_qc_completed || data.actual_qc_completed),
      cleanDate(detailData.actual_complete || data.actual_complete),
      planDeliveryDate,
      finalTargetSubmitDue,
      cleanDate(detailData.revised_target_date || data.revised_target_date),
      cleanDate(detailData.x_fty_date || data.x_fty_date),
      pcdDateVal,
      cleanDate(detailData.pld_date || data.pld_date),
      trimStatus,
      detailData.trim_notes || data.trim_notes || '',
      detailData.operator_name || data.operator_name || null,
      Number(detailData.operator_count || data.operator_count) || 0,
      JSON.stringify(detailData.operator_assignments || data.operator_assignments || []),
      boolParam(detailData.is_bulk_process || data.is_bulk_process),
      Number(detailData.md_lead_time_days || data.md_lead_time_days) || 10,
      Number(detailData.target_productivity_per_op_day || data.target_productivity_per_op_day) || 0.8,
      sched.sewingOps || Number(detailData.allocated_operators || data.allocated_operators) || 1,
      sched.sewingDurationDays || Number(detailData.calculated_require_days || data.calculated_require_days) || 1,
      planSewingStart || todayIso,
      planDeliveryDate || todayIso,
      sched.riskStatus,
      useCustomSewingVal ? sewingOpsVal : sched.sewingOps,
      sewingProdVal,
      useCustomSewingVal ? sched.sewingDurationDays : sewingLeadDaysVal,
      boolParam(useCustomSewingVal),
      settingStartDate,
      detailData.created_by || data.created_by || 'manual'
    ];

    await query(sqlDetails, detailValues);
    await syncActiveSampleSchedulesInDb().catch(() => {});

    // Initial scan log
    await query(
      'INSERT INTO scan_logs (scan_id, sample_id, stage, operator_ids, notes) VALUES (?, ?, ?, ?, ?)',
      [`SCN-${Date.now().toString().slice(-6)}`, sampleId, statusVal, '[]', 'Sample order registered in SRMS.']
    ).catch(() => {});

    const createdRows = await query(`${SELECT_SAMPLE_ORDERS_JOIN} WHERE o.sample_id = ?`, [sampleId]).catch(() => []);

    res.status(201).json({ 
      success: true, 
      message: 'Sample order berhasil disimpan ke 2 tabel (sample_orders & sample_order_details)', 
      id: sampleId,
      sample_id: sampleId,
      data: createdRows && createdRows[0] ? formatSampleOrder(createdRows[0]) : null,
      tables: {
        sample_orders: 1,
        sample_order_details: 1
      }
    });
  } catch (err) {
    console.error('[Error create sample order]:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Whitelist Stages Aman
const VALID_SAMPLE_STAGES = ['DRAFT', 'CUTTING', 'PRINT_EMBRO', 'SEWING', 'WASHING', 'QC', 'COMPLETED', 'CANCELLED', 'ON_HOLD'];

// PUT /api/sample-orders/:id/hold
router.put('/:id/hold', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason = '', custom_date } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, error: 'Alasan hold buyer wajib diisi' });
    }

    const [existing] = await query('SELECT status_sample FROM sample_orders WHERE sample_id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Sample order tidak ditemukan' });
    }

    const currentStage = existing.status_sample || 'DRAFT';
    const effectiveDate = cleanDate(custom_date);
    const holdTimestamp = effectiveDate ? `${effectiveDate} 12:00:00` : new Date();

    // 1. Update status_sample ke ON_HOLD
    await query(
      'UPDATE sample_orders SET status_sample = ?, updated_at = NOW() WHERE sample_id = ?',
      ['ON_HOLD', id]
    );

    // 2. Simpan previous_stage, hold_reason, hold_date
    await query(`
      UPDATE sample_order_details 
      SET previous_stage = ?, hold_reason = ?, hold_date = ?, updated_at = NOW()
      WHERE sample_id = ?
    `, [currentStage, reason.trim(), holdTimestamp, id]);

    // 3. Catat riwayat ke scan_logs
    const scanId = `SCN-HLD-${Date.now().toString().slice(-6)}`;
    await query(
      'INSERT INTO scan_logs (scan_id, sample_id, stage, operator_ids, notes, scanned_at) VALUES (?, ?, ?, ?, ?, ?)',
      [
        scanId,
        id,
        'ON_HOLD',
        '[]',
        `[HOLD BUYER] ${reason.trim()} (Ditahan saat berada di stage: ${currentStage})`,
        holdTimestamp
      ]
    );

    // 4. Sinkronisasi ulang jadwal planning
    await syncActiveSampleSchedulesInDb().catch(() => {});

    const [updatedRow] = await query(`${SELECT_SAMPLE_ORDERS_JOIN} WHERE o.sample_id = ?`, [id]);
    res.json({
      success: true,
      message: `Sample order ${id} berhasil di-hold buyer pada tahapan ${currentStage}`,
      data: updatedRow ? formatSampleOrder(updatedRow) : null
    });
  } catch (err) {
    console.error('[Error hold sample order]:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/sample-orders/:id/resume
router.put('/:id/resume', async (req, res) => {
  try {
    const { id } = req.params;
    const { notes = '', custom_date } = req.body;

    const [existing] = await query(`
      SELECT o.status_sample, d.previous_stage, d.hold_reason, d.hold_date
      FROM sample_orders o
      LEFT JOIN sample_order_details d ON o.sample_id = d.sample_id
      WHERE o.sample_id = ?
    `, [id]);

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Sample order tidak ditemukan' });
    }

    const restoreStage = (existing.previous_stage && existing.previous_stage !== 'ON_HOLD') ? existing.previous_stage : 'DRAFT';
    const effectiveDate = cleanDate(custom_date);
    const resumeTimestamp = effectiveDate ? `${effectiveDate} 12:00:00` : new Date();

    // 1. Update status_sample ke restoreStage
    await query(
      'UPDATE sample_orders SET status_sample = ?, updated_at = NOW() WHERE sample_id = ?',
      [restoreStage, id]
    );

    // 2. Clear hold status di details
    await query(`
      UPDATE sample_order_details 
      SET hold_reason = NULL, hold_date = NULL, updated_at = NOW()
      WHERE sample_id = ?
    `, [id]);

    // 3. Catat ke scan_logs
    const scanId = `SCN-RSM-${Date.now().toString().slice(-6)}`;
    await query(
      'INSERT INTO scan_logs (scan_id, sample_id, stage, operator_ids, notes, scanned_at) VALUES (?, ?, ?, ?, ?, ?)',
      [
        scanId,
        id,
        restoreStage,
        '[]',
        `[RESUME / UNHOLD] Sample order diaktifkan kembali ke tahapan ${restoreStage}. ${notes ? `Catatan: ${notes.trim()}` : ''}`,
        resumeTimestamp
      ]
    );

    await syncActiveSampleSchedulesInDb().catch(() => {});

    const [updatedRow] = await query(`${SELECT_SAMPLE_ORDERS_JOIN} WHERE o.sample_id = ?`, [id]);
    res.json({
      success: true,
      message: `Sample order ${id} berhasil di-resume kembali ke tahapan ${restoreStage}`,
      data: updatedRow ? formatSampleOrder(updatedRow) : null
    });
  } catch (err) {
    console.error('[Error resume sample order]:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/sample-orders/:id/cancel
router.put('/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason = '', custom_date } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, error: 'Alasan pembatalan (cancel) buyer wajib diisi' });
    }

    const [existing] = await query('SELECT status_sample FROM sample_orders WHERE sample_id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Sample order tidak ditemukan' });
    }

    const currentStage = existing.status_sample || 'DRAFT';
    const effectiveDate = cleanDate(custom_date);
    const cancelTimestamp = effectiveDate ? `${effectiveDate} 12:00:00` : new Date();

    // 1. Update status_sample ke CANCELLED
    await query(
      'UPDATE sample_orders SET status_sample = ?, updated_at = NOW() WHERE sample_id = ?',
      ['CANCELLED', id]
    );

    // 2. Simpan cancel details
    await query(`
      UPDATE sample_order_details 
      SET previous_stage = ?, cancel_reason = ?, cancel_date = ?, updated_at = NOW()
      WHERE sample_id = ?
    `, [currentStage, reason.trim(), cancelTimestamp, id]);

    // 3. Catat ke scan_logs
    const scanId = `SCN-CNC-${Date.now().toString().slice(-6)}`;
    await query(
      'INSERT INTO scan_logs (scan_id, sample_id, stage, operator_ids, notes, scanned_at) VALUES (?, ?, ?, ?, ?, ?)',
      [
        scanId,
        id,
        'CANCELLED',
        '[]',
        `[CANCEL BUYER] ${reason.trim()} (Dibatalkan saat berada di stage: ${currentStage})`,
        cancelTimestamp
      ]
    );

    await syncActiveSampleSchedulesInDb().catch(() => {});

    const [updatedRow] = await query(`${SELECT_SAMPLE_ORDERS_JOIN} WHERE o.sample_id = ?`, [id]);
    res.json({
      success: true,
      message: `Sample order ${id} berhasil dibatalkan (CANCELLED) oleh buyer`,
      data: updatedRow ? formatSampleOrder(updatedRow) : null
    });
  } catch (err) {
    console.error('[Error cancel sample order]:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/sample-orders/:id/stage
router.put('/:id/stage', async (req, res) => {
  try {
    const { id } = req.params;
    const { nextStage, operator_ids = [], notes = '', custom_date } = req.body;

    if (!nextStage || !VALID_SAMPLE_STAGES.includes(nextStage)) {
      return res.status(400).json({ 
        success: false, 
        error: `Tahapan "${nextStage}" tidak valid. Hanya menerima: ${VALID_SAMPLE_STAGES.join(', ')}` 
      });
    }

    const effectiveDate = custom_date ? cleanDate(custom_date) : null;

    // 1. Update status_sample on sample_orders
    await query(
      'UPDATE sample_orders SET status_sample = ?, updated_at = NOW() WHERE sample_id = ?',
      [nextStage, id]
    );

    // 2. Update actual timestamp on sample_order_details
    const stageTimestampMap = {
      CUTTING: 'date_actual_cutting',
      PRINT_EMBRO: 'date_embro_print_send',
      SEWING: 'actual_sewing_start',
      WASHING: 'date_washing_send',
      QC: 'actual_sewing_finish',
      COMPLETED: 'actual_qc_completed'
    };

    let detailSql = 'UPDATE sample_order_details SET updated_at = NOW()';
    const detailParams = [];

    if (stageTimestampMap[nextStage]) {
      if (effectiveDate) {
        detailSql += `, ${stageTimestampMap[nextStage]} = ?`;
        detailParams.push(effectiveDate);
      } else {
        detailSql += `, ${stageTimestampMap[nextStage]} = COALESCE(${stageTimestampMap[nextStage]}, NOW())`;
      }
    }

    if (nextStage === 'COMPLETED') {
      if (effectiveDate) {
        detailSql += ', actual_complete = ?';
        detailParams.push(effectiveDate);
      } else {
        detailSql += ', actual_complete = COALESCE(actual_complete, CURRENT_DATE)';
      }
    }

    // Aturan Kesiapan Material:
    // 1. Sudah potong belum sewing (CUTTING, PRINT_EMBRO): Pola, Marker, Kain = OK, Trims = Belum
    if (nextStage === 'CUTTING' || nextStage === 'PRINT_EMBRO') {
      detailSql += ', date_fabric_received = COALESCE(date_fabric_received, CURRENT_DATE)';
      detailSql += ', date_actual_pattern_ready = COALESCE(date_actual_pattern_ready, CURRENT_DATE)';
      detailSql += ', date_actual_cutting = COALESCE(date_actual_cutting, NOW())';
      detailSql += ", trim_status = COALESCE(trim_status, 'NOT_RECEIVED')";
    }

    // 2. Sudah sewing (SEWING, WASHING, QC, COMPLETED): Pola, Marker, Kain, Trims = OK
    if (['SEWING', 'WASHING', 'QC', 'COMPLETED'].includes(nextStage)) {
      detailSql += ', date_fabric_received = COALESCE(date_fabric_received, CURRENT_DATE)';
      detailSql += ', date_actual_pattern_ready = COALESCE(date_actual_pattern_ready, CURRENT_DATE)';
      detailSql += ', date_actual_cutting = COALESCE(date_actual_cutting, NOW())';
      detailSql += ", trim_status = 'RECEIVED'";
      detailSql += ', date_trims_received = COALESCE(date_trims_received, CURRENT_DATE)';
    }

    if (nextStage === 'SEWING') {
      if (effectiveDate) {
        detailSql += ', setting_start_date = COALESCE(setting_start_date, ?)';
        detailParams.push(effectiveDate);
      } else {
        detailSql += ', setting_start_date = COALESCE(setting_start_date, CURRENT_DATE)';
      }
    }

    if (operator_ids && operator_ids.length > 0) {
      const allOps = await query('SELECT id, operator_id, name FROM operators').catch(() => []);
      const opInfo = extractSampleOperatorNames({ operator_assignments: operator_ids }, allOps);
      detailSql += ', operator_count = ?, operator_name = ?, operator_assignments = ?, sewing_operators = ?, allocated_operators = ?';
      detailParams.push(
        opInfo.count || operator_ids.length,
        opInfo.names.join(', ') || null,
        JSON.stringify(opInfo.assignments),
        Math.max(1, opInfo.count || operator_ids.length),
        Math.max(1, opInfo.count || operator_ids.length)
      );
    }

    detailSql += ' WHERE sample_id = ?';
    detailParams.push(id);

    await query(detailSql, detailParams);

    if (['SEWING', 'COMPLETED', 'CANCELLED'].includes(nextStage)) {
      await syncActiveSampleSchedulesInDb().catch(() => {});
    }

    // 3. Record scan log
    const logDate = effectiveDate || new Date();
    await query(
      'INSERT INTO scan_logs (scan_id, sample_id, stage, operator_ids, notes, scanned_at) VALUES (?, ?, ?, ?, ?, ?)',
      [
        `SCN-${Date.now().toString().slice(-6)}`,
        id,
        nextStage,
        JSON.stringify(operator_ids),
        notes || (effectiveDate ? `Stage updated to ${nextStage} (Tanggal: ${effectiveDate})` : `Stage updated to ${nextStage}`),
        logDate
      ]
    );

    res.json({ success: true, message: `Sample advanced to ${nextStage}` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/sample-orders/:id/materials
router.put('/:id/materials', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const fields = [];
    const params = [];

    // Fabric received date & status
    if (updates.date_fabric_received !== undefined || updates.received_fabric !== undefined || updates.is_fabric_received !== undefined) {
      const fDate = cleanDate(updates.date_fabric_received || updates.received_fabric);
      const isFabricRcvd = Boolean(updates.is_fabric_received || fDate);
      const finalFDate = fDate || (isFabricRcvd ? formatDateKey(new Date()) : null);
      fields.push('date_fabric_received = ?');
      params.push(finalFDate);
    }

    // Trims received date & status
    if (updates.date_trims_received !== undefined || updates.received_trim !== undefined || updates.trim_status !== undefined) {
      const tDate = cleanDate(updates.date_trims_received || updates.received_trim);
      const tStatus = updates.trim_status || (tDate ? 'RECEIVED' : 'NOT_RECEIVED');
      const finalTDate = tDate || (tStatus === 'RECEIVED' ? formatDateKey(new Date()) : null);
      fields.push('date_trims_received = ?');
      params.push(finalTDate);
      fields.push('trim_status = ?');
      params.push(tStatus);
    }

    if (updates.trim_notes !== undefined) {
      fields.push('trim_notes = ?');
      params.push(updates.trim_notes);
    }

    // Actual pattern ready
    if (updates.date_actual_pattern_ready !== undefined || updates.actual_pattern_date !== undefined || updates.actual_pattern_received !== undefined) {
      const pDate = cleanDate(updates.date_actual_pattern_ready || updates.actual_pattern_date || updates.actual_pattern_received);
      fields.push('date_actual_pattern_ready = ?');
      params.push(pDate);
    }

    // Actual cutting / marker
    if (updates.date_actual_cutting !== undefined || updates.actual_cutting !== undefined || updates.actual_marker_received !== undefined) {
      const cDate = cleanDate(updates.date_actual_cutting || updates.actual_cutting || updates.actual_marker_received);
      fields.push('date_actual_cutting = ?');
      params.push(cDate);
    }

    if (fields.length === 0) {
      return res.status(400).json({ success: false, error: 'No valid material fields provided' });
    }

    fields.push('updated_at = NOW()');
    params.push(id);

    const sql = `UPDATE sample_order_details SET ${fields.join(', ')} WHERE sample_id = ?`;
    await query(sql, params);

    res.json({ success: true, message: 'Material readiness updated in sample_order_details' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/sample-orders/:id/planning
router.put('/:id/planning', async (req, res) => {
  try {
    await ensureSampleOrderColumns();
    const { id } = req.params;
    const updates = req.body;

    const fields = [];
    const params = [];

    // Custom Setting Start column (saved to DB when filled, cleared to NULL when emptied)
    if (updates.setting_start_date !== undefined) {
      fields.push('setting_start_date = ?');
      params.push(cleanDate(updates.setting_start_date));
    }

    // Map planning date milestones
    if (updates.plan_pattern_ready !== undefined || updates.plan_pattern_date !== undefined) {
      fields.push('plan_pattern_ready = ?');
      params.push(cleanDate(updates.plan_pattern_ready || updates.plan_pattern_date));
    }

    if (updates.plan_cutting !== undefined || updates.plan_cutting_date !== undefined) {
      fields.push('plan_cutting = ?');
      params.push(cleanDate(updates.plan_cutting || updates.plan_cutting_date));
    }

    if (updates.plan_sewing_start !== undefined) {
      fields.push('plan_sewing_start = ?');
      params.push(cleanDate(updates.plan_sewing_start));
    }

    if (updates.plan_sewing_finish !== undefined) {
      fields.push('plan_sewing_finish = ?');
      params.push(cleanDate(updates.plan_sewing_finish));
    }

    if (updates.plan_washing_send !== undefined) {
      fields.push('plan_washing_send = ?');
      params.push(cleanDate(updates.plan_washing_send));
    }

    if (updates.plan_washing_receive !== undefined) {
      fields.push('plan_washing_receive = ?');
      params.push(cleanDate(updates.plan_washing_receive));
    }

    if (updates.plan_delivery_date !== undefined) {
      fields.push('plan_delivery_date = ?');
      params.push(cleanDate(updates.plan_delivery_date));
    }

    if (updates.target_submit_due_date !== undefined) {
      fields.push('target_submit_due_date = ?');
      params.push(cleanDate(updates.target_submit_due_date));
    }

    if (updates.pcd_date !== undefined) {
      fields.push('pcd_date = ?');
      params.push(cleanDate(updates.pcd_date));
    }

    if (updates.pcd_risk_status !== undefined) {
      fields.push('pcd_risk_status = ?');
      params.push(updates.pcd_risk_status);
    }

    if (updates.sewing_operators !== undefined) {
      fields.push('sewing_operators = ?');
      params.push(Number(updates.sewing_operators) || 1);
    }

    if (updates.sewing_productivity !== undefined) {
      fields.push('sewing_productivity = ?');
      params.push(Number(updates.sewing_productivity) || 0.8);
    }

    if (updates.sewing_lead_time_days !== undefined) {
      fields.push('sewing_lead_time_days = ?');
      params.push(Number(updates.sewing_lead_time_days) || 4);
    }

    if (updates.use_custom_sewing !== undefined) {
      fields.push('use_custom_sewing = ?');
      params.push(boolParam(updates.use_custom_sewing));
    }

    if (updates.allocated_operators !== undefined) {
      fields.push('allocated_operators = ?');
      params.push(Number(updates.allocated_operators) || 1);
    }

    if (updates.target_productivity_per_op_day !== undefined) {
      fields.push('target_productivity_per_op_day = ?');
      params.push(Number(updates.target_productivity_per_op_day) || 0.8);
    }

    if (updates.calculated_require_days !== undefined) {
      fields.push('calculated_require_days = ?');
      params.push(Number(updates.calculated_require_days) || 1);
    }

    if (updates.planned_start_date !== undefined) {
      fields.push('planned_start_date = ?');
      params.push(cleanDate(updates.planned_start_date));
    }

    if (updates.estimated_finish_date !== undefined) {
      fields.push('estimated_finish_date = ?');
      params.push(cleanDate(updates.estimated_finish_date));
    }

    if (updates.md_lead_time_days !== undefined) {
      fields.push('md_lead_time_days = ?');
      params.push(Number(updates.md_lead_time_days) || 10);
    }

    if (updates.operator_name !== undefined) {
      const cleanedName = updates.operator_name ? String(updates.operator_name).trim().slice(0, 255) : null;
      fields.push('operator_name = ?');
      params.push(cleanedName);
    }

    if (updates.operator_count !== undefined) {
      fields.push('operator_count = ?');
      params.push(Math.max(0, Number(updates.operator_count) || 0));
    }

    if (updates.operator_assignments !== undefined) {
      const assignmentsPayload = Array.isArray(updates.operator_assignments)
        ? updates.operator_assignments
        : [];
      fields.push('operator_assignments = ?');
      params.push(JSON.stringify(assignmentsPayload));
    }

    if (fields.length === 0) {
      return res.status(400).json({ success: false, error: 'No valid planning fields provided' });
    }

    fields.push('updated_at = NOW()');
    params.push(id);

    const sql = `UPDATE sample_order_details SET ${fields.join(', ')} WHERE sample_id = ?`;
    await query(sql, params);

    // Re-sync all active sample schedules in DB so operator-capacity shifts cascade accurately
    await syncActiveSampleSchedulesInDb().catch(err => console.warn('[syncActiveSampleSchedulesInDb]', err.message));

    res.json({ success: true, message: 'Auto planning updated in sample_order_details' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/sample-orders/sync-forecast-pcd
router.post('/sync-forecast-pcd', async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Daftar forecast item kosong' });
    }

    let updatedCount = 0;
    for (const item of items) {
      if ((item.sample_id || item.style) && item.pcd_date) {
        const syncSql = isPostgres
          ? `
            UPDATE sample_order_details d
            SET pcd_date = ?,
                target_submit_due_date = COALESCE(?, d.target_submit_due_date),
                updated_at = NOW()
            FROM sample_orders o
            WHERE d.sample_id = o.sample_id
              AND (d.sample_id = ? OR o.style = ?)
          `
          : `
            UPDATE sample_order_details d
            JOIN sample_orders o ON d.sample_id = o.sample_id
            SET d.pcd_date = ?, 
                d.target_submit_due_date = COALESCE(?, d.target_submit_due_date), 
                d.updated_at = NOW() 
            WHERE d.sample_id = ? OR o.style = ?
          `;

        const queryRes = await query(syncSql, [
          item.pcd_date,
          item.target_submit_due_date || null,
          item.sample_id || '',
          item.style || ''
        ]);

        if (queryRes && queryRes.affectedRows > 0) {
          updatedCount += queryRes.affectedRows;
        }
      }
    }

    res.json({
      success: true,
      message: `Berhasil menyinkronkan PCD untuk ${updatedCount} sample order dari forecast planning`,
      updated_count: updatedCount
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/sample-orders/:id/actuals (Update actual milestone dates in sample_order_details)
router.put('/:id/actuals', async (req, res) => {
  try {
    await ensureSampleOrderColumns();
    const { id } = req.params;
    const body = req.body || {};

    const allowedDateFields = [
      'date_fabric_received',
      'date_trims_received',
      'date_actual_pattern_ready',
      'date_actual_cutting',
      'date_embro_print_send',
      'date_embro_print_received',
      'actual_sewing_start',
      'actual_sewing_finish',
      'date_washing_send',
      'date_washing_received',
      'date_bounding_send',
      'date_bounding_received',
      'actual_qc_completed',
      'actual_complete',
      'actual_submit'
    ];

    // Aliases support
    if (body.actual_sample_submit !== undefined && body.actual_submit === undefined) {
      body.actual_submit = body.actual_sample_submit;
    }
    if (body.actual_pattern_ready !== undefined && body.date_actual_pattern_ready === undefined) {
      body.date_actual_pattern_ready = body.actual_pattern_ready;
    }
    if (body.actual_cutting !== undefined && body.date_actual_cutting === undefined) {
      body.date_actual_cutting = body.actual_cutting;
    }
    if (body.actual_send_print_embro !== undefined && body.date_embro_print_send === undefined) {
      body.date_embro_print_send = body.actual_send_print_embro;
    }
    if (body.actual_receive_print_embro !== undefined && body.date_embro_print_received === undefined) {
      body.date_embro_print_received = body.actual_receive_print_embro;
    }
    if (body.actual_send_washing !== undefined && body.date_washing_send === undefined) {
      body.date_washing_send = body.actual_send_washing;
    }
    if (body.actual_receive_washing !== undefined && body.date_washing_received === undefined) {
      body.date_washing_received = body.actual_receive_washing;
    }

    const setClauses = [];
    const params = [];

    for (const field of allowedDateFields) {
      if (body[field] !== undefined) {
        setClauses.push(`${field} = ?`);
        params.push(cleanDate(body[field]));
      }
    }

    // Jika actual_sewing_start diisi, gunakan otomatis untuk setting_start_date
    if (body.actual_sewing_start !== undefined) {
      const cleanedActualStart = cleanDate(body.actual_sewing_start);
      if (cleanedActualStart) {
        setClauses.push('setting_start_date = ?');
        params.push(cleanedActualStart);
      }
    }

    if (setClauses.length === 0) {
      return res.status(400).json({ success: false, error: 'Tidak ada data tanggal aktual yang dikirim' });
    }

    setClauses.push('updated_at = NOW()');
    params.push(id);

    await query(
      `UPDATE sample_order_details SET ${setClauses.join(', ')} WHERE sample_id = ?`,
      params
    );

    // If status_sample also specified in body, update header table; otherwise auto-sync to derived stage
    if (body.status_sample || body.status) {
      const nextStatus = body.status_sample || body.status;
      await query(
        'UPDATE sample_orders SET status_sample = ?, updated_at = NOW() WHERE sample_id = ?',
        [nextStatus, id]
      ).catch(() => {});
    } else {
      const autoSyncSql = isPostgres
        ? `
          UPDATE sample_orders o
          SET status_sample = CASE
            WHEN o.status_sample IN ('ON_HOLD', 'CANCELLED') THEN o.status_sample
            WHEN d.actual_submit IS NOT NULL THEN 'COMPLETED'
            WHEN d.actual_qc_completed IS NOT NULL THEN 'QC'
            WHEN d.date_washing_received IS NOT NULL OR d.date_washing_send IS NOT NULL THEN 'WASHING'
            WHEN d.actual_sewing_start IS NOT NULL OR d.actual_sewing_finish IS NOT NULL THEN 'SEWING'
            WHEN d.date_embro_print_received IS NOT NULL OR d.date_embro_print_send IS NOT NULL THEN 'PRINT_EMBRO'
            WHEN d.date_actual_cutting IS NOT NULL THEN 'CUTTING'
            ELSE o.status_sample
          END,
          updated_at = NOW()
          FROM sample_order_details d
          WHERE o.sample_id = d.sample_id
            AND o.sample_id = ?
            AND o.status_sample NOT IN ('ON_HOLD', 'CANCELLED')
        `
        : `
          UPDATE sample_orders o
          JOIN sample_order_details d ON o.sample_id = d.sample_id
          SET o.status_sample = CASE
            WHEN o.status_sample IN ('ON_HOLD', 'CANCELLED') THEN o.status_sample
            WHEN d.actual_submit IS NOT NULL THEN 'COMPLETED'
            WHEN d.actual_qc_completed IS NOT NULL THEN 'QC'
            WHEN d.date_washing_received IS NOT NULL OR d.date_washing_send IS NOT NULL THEN 'WASHING'
            WHEN d.actual_sewing_start IS NOT NULL OR d.actual_sewing_finish IS NOT NULL THEN 'SEWING'
            WHEN d.date_embro_print_received IS NOT NULL OR d.date_embro_print_send IS NOT NULL THEN 'PRINT_EMBRO'
            WHEN d.date_actual_cutting IS NOT NULL THEN 'CUTTING'
            ELSE o.status_sample
          END,
          o.updated_at = NOW()
          WHERE o.sample_id = ? AND o.status_sample NOT IN ('ON_HOLD', 'CANCELLED')
        `;
      await query(autoSyncSql, [id]).catch(() => {});
    }

    await syncActiveSampleSchedulesInDb().catch(() => {});

    const rows = await query(`${SELECT_SAMPLE_ORDERS_JOIN} WHERE o.sample_id = ?`, [id]);
    res.json({ 
      success: true, 
      message: 'Tanggal aktual aktivitas berhasil disimpan', 
      data: formatSampleOrder(rows[0]) 
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/sample-orders/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await query('DELETE FROM sample_order_details WHERE sample_id = ?', [id]).catch(() => {});
    await query('DELETE FROM sample_orders WHERE sample_id = ?', [id]);
    await syncActiveSampleSchedulesInDb().catch(() => {});
    res.json({ success: true, message: 'Sample order deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
