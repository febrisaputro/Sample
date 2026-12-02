// ============================================================================
// DATA DUMMY UNTUK DEMO / PRESENTASI (Buyer: ANN TAYLOR - ATR)
// ----------------------------------------------------------------------------
// Lokasi Folder: src/data/demo/
// Catatan:
// - Data ini HANYA tersimpan di file lokal JavaScript dan TIDAK PERNAH
//   disimpan ke database MySQL.
// - Kapan pun dibutuhkan untuk presentasi atau demo offline, data ini
//   bisa diaktifkan dengan mengubah DEMO_MODE = true di src/config/appConfig.js.
// ============================================================================

import {
  formatDateKey,
  addWorkingDays,
  subtractWorkingDays,
  calculateFleetSampleSchedules,
  applyScheduleToSampleObject,
  getEffectiveOperatorCapacity
} from '../../utils/workingDays.js';

import { INITIAL_DEFECT_AREAS, INITIAL_DEFECT_TYPES } from '../mockData.js';

const TODAY = formatDateKey(new Date());
const THIS_YEAR = new Date().getFullYear();

// ---------------------------------------------------------------------------
// MASTER: HARI LIBUR (Nasional + 1 libur pabrik di depan agar terlihat di Gantt)
// ---------------------------------------------------------------------------
const NATIONAL_HOLIDAYS = [
  { id: 1, holiday_date: `${THIS_YEAR}-01-01`, holiday_name: 'Tahun Baru Masehi', holiday_type: 'NATIONAL' },
  { id: 2, holiday_date: `${THIS_YEAR}-05-01`, holiday_name: 'Hari Buruh Internasional', holiday_type: 'NATIONAL' },
  { id: 3, holiday_date: `${THIS_YEAR}-08-17`, holiday_name: 'Hari Kemerdekaan RI', holiday_type: 'NATIONAL' },
  { id: 4, holiday_date: `${THIS_YEAR}-12-24`, holiday_name: 'Cuti Bersama Natal', holiday_type: 'FACTORY' },
  { id: 5, holiday_date: `${THIS_YEAR}-12-25`, holiday_name: 'Hari Raya Natal', holiday_type: 'NATIONAL' }
];

const FACTORY_HOLIDAY_DATE = addWorkingDays(TODAY, 8, NATIONAL_HOLIDAYS);

export const DEMO_HOLIDAYS = [
  ...NATIONAL_HOLIDAYS,
  { id: 6, holiday_date: FACTORY_HOLIDAY_DATE, holiday_name: 'Libur Pabrik (Maintenance Mesin Sewing)', holiday_type: 'FACTORY' }
];

// Helper: tanggal hari kerja relatif terhadap hari ini (negatif = mundur)
const wd = (n) => (n >= 0
  ? addWorkingDays(TODAY, n, DEMO_HOLIDAYS)
  : subtractWorkingDays(TODAY, -n, DEMO_HOLIDAYS));
const ts = (dateKey, hour = 8) => `${dateKey}T${String(hour).padStart(2, '0')}:00:00`;

// ---------------------------------------------------------------------------
// MASTER: BUYER (hanya ANN TAYLOR)
// ---------------------------------------------------------------------------
export const DEMO_BUYERS = [
  {
    id: 'BUY-ATR',
    name: 'ANN TAYLOR',
    buyer_name: 'ANN TAYLOR',
    brand_code: 'ATR',
    country: 'Amerika Serikat',
    contact_person: 'Jessica Morgan (ATR Technical Design)'
  }
];

const BUYER = DEMO_BUYERS[0];

// ---------------------------------------------------------------------------
// MASTER: JENIS SAMPLE, SIZE, ITEM
// ---------------------------------------------------------------------------
export const DEMO_SAMPLE_TYPES = [
  { id: 'ST-PROTO', type_code: 'PROTO', type_name: 'Proto Sample', description: 'Sample pengembangan awal desain' },
  { id: 'ST-FITQR', type_code: 'FIT/QR', type_name: 'Fit / Quick Response', description: 'Sample fitting & revisi cepat' },
  { id: 'ST-LR', type_code: 'LR', type_name: 'Line Review', description: 'Sample untuk line review buyer' },
  { id: 'ST-PPS', type_code: 'PPS', type_name: 'Pre-Production Sample', description: 'Sample persetujuan sebelum bulk' },
  { id: 'ST-SMS', type_code: 'SMS', type_name: 'Salesman Sample', description: 'Sample untuk tim sales / showroom' },
  { id: 'ST-GMT', type_code: 'GMT', type_name: 'Garment Test', description: 'Sample untuk uji lab garment' },
  { id: 'ST-PHS', type_code: 'PHS', type_name: 'Photo Shoot Sample', description: 'Sample untuk keperluan foto katalog' }
];

export const DEMO_SIZES = [
  { id: 'SZ-0', size_name: '0', category: 'Numeric (Women US)', sort_order: 1, description: 'US 0' },
  { id: 'SZ-2', size_name: '2', category: 'Numeric (Women US)', sort_order: 2, description: 'US 2' },
  { id: 'SZ-4', size_name: '4', category: 'Numeric (Women US)', sort_order: 3, description: 'US 4' },
  { id: 'SZ-6', size_name: '6', category: 'Numeric (Women US)', sort_order: 4, description: 'US 6 (Base Size)' },
  { id: 'SZ-8', size_name: '8', category: 'Numeric (Women US)', sort_order: 5, description: 'US 8' },
  { id: 'SZ-10', size_name: '10', category: 'Numeric (Women US)', sort_order: 6, description: 'US 10' },
  { id: 'SZ-S', size_name: 'S', category: 'Alpha', sort_order: 10, description: 'Small' },
  { id: 'SZ-M', size_name: 'M', category: 'Alpha', sort_order: 11, description: 'Medium' },
  { id: 'SZ-L', size_name: 'L', category: 'Alpha', sort_order: 12, description: 'Large' }
];

export const DEMO_PRODUCT_ITEMS = [
  { id: 'ITM-01', item_code: 'PANT', item_name: 'Pants / Celana Panjang', category: 'BOTTOM', description: 'Trouser, wide leg, straight leg' },
  { id: 'ITM-02', item_code: 'SKIRT', item_name: 'Skirt / Rok', category: 'BOTTOM', description: 'Pencil, midi, pleated skirt' },
  { id: 'ITM-03', item_code: 'SHORT', item_name: 'Shorts / Celana Pendek', category: 'BOTTOM', description: 'Paperbag & tailored short' },
  { id: 'ITM-04', item_code: 'DRESS', item_name: 'Dress / Gaun', category: 'ONE_PIECE', description: 'Sheath dress, trench dress' },
  { id: 'ITM-05', item_code: 'BLAZER', item_name: 'Blazer / Jas', category: 'OUTERWEAR', description: 'Tweed & tailored blazer' }
];

// ---------------------------------------------------------------------------
// MASTER: OPERATOR (5 operator, 1 sedang cuti -> kapasitas 4 operator/hari)
// ---------------------------------------------------------------------------
export const DEMO_OPERATORS = [
  { id: 'OP-001', operator_id: 'OP-001', name: 'Siti Aminah', skill_level: 'MASTER_SAMPLE', specialties: ['PROTO', 'PPS', 'SMS'], daily_capacity_minutes: 480, is_available: true },
  { id: 'OP-002', operator_id: 'OP-002', name: 'Budi Santoso', skill_level: 'SENIOR', specialties: ['FIT/QR', 'GMT', 'PPS'], daily_capacity_minutes: 480, is_available: true },
  { id: 'OP-003', operator_id: 'OP-003', name: 'Dewi Lestari', skill_level: 'SENIOR', specialties: ['LR', 'PROTO'], daily_capacity_minutes: 480, is_available: true },
  { id: 'OP-004', operator_id: 'OP-004', name: 'Rina Wulandari', skill_level: 'INTERMEDIATE', specialties: ['PHS', 'SMS'], daily_capacity_minutes: 480, is_available: true },
  { id: 'OP-005', operator_id: 'OP-005', name: 'Eko Prasetyo', skill_level: 'JUNIOR', specialties: ['GMT', 'LR'], daily_capacity_minutes: 480, is_available: false, current_active_task: 'Cuti Tahunan' }
];

// ---------------------------------------------------------------------------
// SAMPLE ORDERS
// ---------------------------------------------------------------------------
const makeSample = (o) => {
  const received = o.received;
  const id = o.sample_id;
  const material = o.material || {};
  const isDone = o.status === 'COMPLETED';
  const base = {
    id,
    sample_id: id,
    parent_sample_id: o.parent_sample_id || null,
    revision_round: o.revision_round || 1,
    buyer_id: BUYER.id,
    buyer_name: BUYER.name,
    season: o.season || 'SPRING 2027',
    style: o.style,
    model: o.model,
    product_item: o.product_item,
    color: o.color,
    size: o.size || '6',
    qty: o.qty || 3,
    sample_type: o.sample_type,
    status_sample: o.sample_type,
    status: o.status,
    md_priority_level: o.priority || 2,
    received_sr: received,
    received_sr_date: received,
    has_washing: Boolean(o.washing),
    washing: Boolean(o.washing),
    has_print_embro: Boolean(o.print_embro),
    print_embro: Boolean(o.print_embro),
    has_bounding: false,
    bounding: false,

    // Material readiness
    is_pattern_received: material.pattern ?? true,
    actual_pattern_received: (material.pattern ?? true) ? received : null,
    is_marker_received: material.marker ?? true,
    actual_marker_received: (material.marker ?? true) ? received : null,
    is_fabric_received: material.fabric ?? true,
    received_fabric: (material.fabric ?? true) ? received : null,
    trim_status: material.trim || 'RECEIVED',
    received_trim: (material.trim || 'RECEIVED') === 'RECEIVED' ? received : null,
    trim_notes: (material.trim || 'RECEIVED') === 'RECEIVED'
      ? 'Trims & aksesoris lengkap (button, zipper, label ATR).'
      : 'Menunggu trims dari supplier (zipper YKK & main label ATR).',

    // Planning
    target_submit_due_date: o.target_due || null,
    pcd_date: o.pcd || null,
    x_fty_date: o.x_fty || null,
    md_lead_time_days: o.washing ? 10 : 7,
    target_productivity_per_op_day: o.prod || 1.5,
    allocated_operators: o.ops || 1,
    use_custom_sewing: Boolean(o.use_custom_sewing),
    sewing_operators: o.ops || 1,
    sewing_productivity: o.prod || 1.5,
    setting_start_date: o.setting_start_date || null,

    // Production actuals
    actual_cutting: o.actual_cutting || null,
    actual_sewing_start: o.actual_sewing_start || null,
    actual_sewing_finish: o.actual_sewing_finish || null,
    actual_send_print_embro: o.actual_send_print_embro || null,
    actual_receive_print_embro: null,
    actual_send_washing: o.actual_send_washing || null,
    actual_receive_washing: null,
    actual_qc_completed: isDone ? o.submitted : null,
    actual_complete: isDone ? o.submitted : null,
    actual_sample_submit: isDone ? o.submitted : null,
    actual_submit: isDone ? o.submitted : null,
    actual_bbr_submit: null,

    operator_count: (o.operators || []).length,
    operator_assignments: (o.operators || []).map(opId => {
      const op = DEMO_OPERATORS.find(x => x.operator_id === opId);
      return { operator_id: opId, operator_name: op ? op.name : opId, assigned_at: ts(o.actual_sewing_start || received, 9) };
    }),

    created_by: 'demo',
    created_at: ts(received, 8),
    updated_at: ts(received, 8)
  };
  return base;
};

const RAW_SAMPLES = [
  // ======================= SUDAH KIRIM / SUBMIT =======================
  {
    sample_id: 'SMP-ATR-2026-001', style: '226-701125', model: 'Curvy Straight Leg Trouser',
    product_item: 'PANT', color: 'Black', sample_type: 'PROTO', status: 'COMPLETED',
    received: wd(-24), submitted: wd(-17), target_due: wd(-17), qty: 2
  },
  {
    sample_id: 'SMP-ATR-2026-002', parent_sample_id: 'SMP-ATR-2026-001', revision_round: 2,
    style: '226-701125', model: 'Curvy Straight Leg Trouser', product_item: 'PANT', color: 'Black',
    sample_type: 'FIT/QR', status: 'COMPLETED', received: wd(-14), submitted: wd(-8), target_due: wd(-7), qty: 2
  },
  {
    sample_id: 'SMP-ATR-2026-003', style: '226-698410', model: 'Seasonless Stretch Pencil Skirt',
    product_item: 'SKIRT', color: 'Navy Night', sample_type: 'PPS', status: 'COMPLETED', washing: true,
    received: wd(-19), submitted: wd(-9), target_due: wd(-9), qty: 4, size: '4'
  },

  // ======================= MASIH BERJALAN (BELUM KIRIM) =======================
  {
    sample_id: 'SMP-ATR-2026-004', style: '226-714263', model: 'Linen Blend Wide Leg Pant',
    product_item: 'PANT', color: 'Natural Linen', sample_type: 'FIT/QR', status: 'QC',
    received: wd(-8), target_due: wd(1), qty: 3,
    actual_cutting: wd(-7), actual_sewing_start: wd(-6), actual_sewing_finish: wd(-1), operators: ['OP-002']
  },
  {
    sample_id: 'SMP-ATR-2026-005', style: '226-730101', model: 'Tweed Fringe Blazer',
    product_item: 'BLAZER', color: 'Ivory Tweed', sample_type: 'PPS', status: 'SEWING', priority: 1,
    received: wd(-5), target_due: wd(3), pcd: wd(12), x_fty: wd(40), qty: 3,
    actual_cutting: wd(-4), actual_sewing_start: wd(-3), operators: ['OP-001']
  },
  {
    sample_id: 'SMP-ATR-2026-006', style: '226-746391', model: 'High Rise Wide Leg Jean',
    product_item: 'PANT', color: 'Mid Indigo Wash', sample_type: 'SMS', status: 'WASHING', washing: true,
    received: wd(-9), target_due: wd(2), qty: 4,
    actual_cutting: wd(-8), actual_sewing_start: wd(-7), actual_sewing_finish: wd(-3), actual_send_washing: wd(-2), operators: ['OP-004']
  },
  {
    sample_id: 'SMP-ATR-2026-007', style: '226-526334', model: 'Pleated Midi Skirt',
    product_item: 'SKIRT', color: 'Camel', sample_type: 'LR', status: 'PRINT_EMBRO', print_embro: true,
    received: wd(-4), target_due: wd(4), qty: 3, size: '4',
    actual_cutting: wd(-3), actual_send_print_embro: wd(-2)
  },
  {
    sample_id: 'SMP-ATR-2026-008', style: '226-863343', model: 'Satin Sheath Dress',
    product_item: 'DRESS', color: 'Emerald Green', sample_type: 'PROTO', status: 'CUTTING',
    received: wd(-2), target_due: wd(5), qty: 2, actual_cutting: wd(-1)
  },
  {
    sample_id: 'SMP-ATR-2026-009', style: '226-714264', model: 'High Rise Ankle Pant',
    product_item: 'PANT', color: 'Charcoal Heather', sample_type: 'GMT', status: 'CUTTING',
    received: wd(-2), target_due: wd(6), qty: 3, actual_cutting: wd(-1)
  },
  {
    sample_id: 'SMP-ATR-2026-010', style: '226-880210', model: 'Paperbag Waist Short',
    product_item: 'SHORT', color: 'Soft Sage', sample_type: 'PROTO', status: 'DRAFT',
    received: wd(-1), target_due: wd(6), qty: 2,
    material: { fabric: false, trim: 'NOT_RECEIVED' }
  },
  {
    sample_id: 'SMP-ATR-2026-011', style: '226-880455', model: 'Belted Trench Dress',
    product_item: 'DRESS', color: 'Khaki', sample_type: 'PPS', status: 'DRAFT', washing: true, priority: 1,
    received: wd(-1), target_due: wd(5), pcd: wd(10), qty: 3,
    material: { marker: false }
  },
  {
    sample_id: 'SMP-ATR-2026-012', style: '226-891002', model: 'Ponte Knit Slim Pant',
    product_item: 'PANT', color: 'Black', sample_type: 'FIT/QR', status: 'DRAFT',
    received: wd(-1), target_due: wd(8), qty: 3, size: '8'
  },
  {
    sample_id: 'SMP-ATR-2026-013', style: '226-891100', model: 'Ruffle Hem Mini Skirt',
    product_item: 'SKIRT', color: 'Blush Pink', sample_type: 'PHS', status: 'DRAFT',
    received: wd(0), target_due: wd(12), qty: 2,
    setting_start_date: wd(9),
    material: { pattern: false, trim: 'NOT_RECEIVED' }
  },
  {
    sample_id: 'SMP-ATR-2026-014', style: '226-902300', model: 'Double-Breasted Tailored Blazer',
    product_item: 'BLAZER', color: 'Navy Pinstripe', sample_type: 'SMS', status: 'DRAFT',
    received: wd(0), target_due: wd(7), qty: 6,
    use_custom_sewing: true, ops: 2, prod: 1.5
  },
  {
    sample_id: 'SMP-ATR-2026-015', style: '226-902410', model: 'Wide Leg Linen Pant',
    product_item: 'PANT', color: 'White', sample_type: 'LR', status: 'DRAFT', priority: 1,
    received: wd(0), target_due: wd(5), qty: 3,
    material: { fabric: false }
  }
];

const buildPlannedSamples = () => {
  const samples = RAW_SAMPLES.map(makeSample);
  const capacity = getEffectiveOperatorCapacity(DEMO_OPERATORS);
  const { schedulesMap } = calculateFleetSampleSchedules(samples, DEMO_HOLIDAYS, capacity);
  return samples
    .map(s => (schedulesMap[s.sample_id] ? applyScheduleToSampleObject(s, schedulesMap[s.sample_id]) : s))
    .sort((a, b) => String(b.sample_id).localeCompare(String(a.sample_id)));
};

export const DEMO_SAMPLE_ORDERS = buildPlannedSamples();

// ---------------------------------------------------------------------------
// QC INSPECTIONS
// ---------------------------------------------------------------------------
export const DEMO_QC_INSPECTIONS = [
  {
    inspection_id: 'QC-INSP-0003',
    sample_id: 'SMP-ATR-2026-003',
    inspector_name: 'Hendra Gunawan (Lead QC)',
    inspected_at: ts(wd(-10), 14),
    result: 'PASS',
    notes: 'Wash shade sesuai standar ATR, measurement dalam toleransi +/- 0.5 cm.',
    actual_measurement_file_url: null,
    actual_measurement_file_name: null,
    actual_measurement_file_type: null,
    actual_measurement_notes: 'Waist 27.5" / Hip 37" (Size 4) - OK',
    defects: [],
    measurements: []
  },
  {
    inspection_id: 'QC-INSP-0002',
    sample_id: 'SMP-ATR-2026-002',
    inspector_name: 'Hendra Gunawan (Lead QC)',
    inspected_at: ts(wd(-9), 15),
    result: 'PASS_WITH_MINOR_TOUCHUP',
    notes: 'Minor touch-up pada waistband, sudah dirapikan sebelum kirim.',
    actual_measurement_file_url: null,
    actual_measurement_file_name: null,
    actual_measurement_file_type: null,
    actual_measurement_notes: 'Inseam 30" OK, front rise +0.3 cm (masih toleransi).',
    defects: [
      {
        id: 1,
        area: 'Waistband (Ban Pinggang)',
        defect_type: 'Puckering (Jahitan Mengkerut)',
        severity: 'MINOR',
        responsible_operator_id: 'OP-002',
        responsible_operator_name: 'Budi Santoso',
        remarks: 'Recorded at Sample Room QC table'
      }
    ],
    measurements: []
  }
];

// ---------------------------------------------------------------------------
// FEEDBACK BUYER
// ---------------------------------------------------------------------------
export const DEMO_BUYER_FEEDBACKS = [
  {
    feedback_id: 'FB-ATR-003',
    sample_id: 'SMP-ATR-2026-003',
    style: '226-698410',
    buyer_name: BUYER.name,
    sample_type: 'PPS',
    feedback_date: wd(-5),
    comment_released_date: wd(-5),
    reviewer_name: 'Jessica Morgan (ATR Technical Design)',
    decision: 'APPROVED',
    rejection_category: null,
    buyer_comments: 'PPS approved. Fit & wash shade on standard. Proceed to bulk production.',
    requires_resample: false,
    next_suggested_sample_type: null,
    remarks: 'Siap bulk production',
    created_at: ts(wd(-5), 10)
  },
  {
    feedback_id: 'FB-ATR-002',
    sample_id: 'SMP-ATR-2026-002',
    style: '226-701125',
    buyer_name: BUYER.name,
    sample_type: 'FIT/QR',
    feedback_date: wd(-3),
    comment_released_date: wd(-3),
    reviewer_name: 'Jessica Morgan (ATR Technical Design)',
    decision: 'APPROVED',
    rejection_category: null,
    buyer_comments: '2nd fit approved with comment: shorten inseam 0.5" for petite size. Proceed to PPS.',
    requires_resample: false,
    next_suggested_sample_type: 'PPS',
    remarks: 'Pola petite diperbarui oleh CAD',
    created_at: ts(wd(-3), 11)
  },
  {
    feedback_id: 'FB-ATR-001',
    sample_id: 'SMP-ATR-2026-001',
    style: '226-701125',
    buyer_name: BUYER.name,
    sample_type: 'PROTO',
    feedback_date: wd(-15),
    comment_released_date: wd(-15),
    reviewer_name: 'Emily Carter (ATR Design Team)',
    decision: 'REVISE',
    rejection_category: 'FIT_MEASUREMENT',
    buyer_comments: 'Hip too tight by 1/2". Front rise needs to drop 1/4". Please resubmit FIT sample.',
    requires_resample: true,
    next_suggested_sample_type: 'FIT/QR',
    remarks: 'Resample FIT dikirim (SMP-ATR-2026-002)',
    created_at: ts(wd(-15), 9)
  }
];

// ---------------------------------------------------------------------------
// AUDIT SCAN LOGS
// ---------------------------------------------------------------------------
export const DEMO_SCAN_LOGS = [
  { scan_id: 'SCN-D010', sample_id: 'SMP-ATR-2026-015', stage: 'DRAFT', operator_ids: [], scanned_at: ts(wd(0), 9), notes: 'Sample order terdaftar di Sample Room & Barcode diterbitkan.' },
  { scan_id: 'SCN-D009', sample_id: 'SMP-ATR-2026-004', stage: 'QC', operator_ids: ['OP-002'], scanned_at: ts(wd(-1), 16), notes: 'Stage berhasil dimajukan ke QC melalui scanner.' },
  { scan_id: 'SCN-D008', sample_id: 'SMP-ATR-2026-008', stage: 'CUTTING', operator_ids: [], scanned_at: ts(wd(-1), 10), notes: 'Stage berhasil dimajukan ke CUTTING melalui scanner.' },
  { scan_id: 'SCN-D007', sample_id: 'SMP-ATR-2026-006', stage: 'WASHING', operator_ids: [], scanned_at: ts(wd(-2), 13), notes: 'Sample dikirim ke laundry untuk Mid Indigo Wash.' },
  { scan_id: 'SCN-D006', sample_id: 'SMP-ATR-2026-007', stage: 'PRINT_EMBRO', operator_ids: [], scanned_at: ts(wd(-2), 11), notes: 'Panel dikirim ke vendor embroidery.' },
  { scan_id: 'SCN-D005', sample_id: 'SMP-ATR-2026-005', stage: 'SEWING', operator_ids: ['OP-001'], scanned_at: ts(wd(-3), 8), notes: 'Operator Siti Aminah (MASTER_SAMPLE) mulai jahit blazer tweed.' },
  { scan_id: 'SCN-D004', sample_id: 'SMP-ATR-2026-002', stage: 'COMPLETED', operator_ids: [], scanned_at: ts(wd(-8), 15), notes: 'Sample lolos QC & dikirim ke ANN TAYLOR.' },
  { scan_id: 'SCN-D003', sample_id: 'SMP-ATR-2026-003', stage: 'COMPLETED', operator_ids: [], scanned_at: ts(wd(-9), 16), notes: 'PPS dikirim ke ANN TAYLOR via DHL.' }
];

// ---------------------------------------------------------------------------
// PRE-PRODUCTION FOLLOW UP (PO Garment Ann Taylor)
// ---------------------------------------------------------------------------
export const DEMO_PRE_PRODUCTION_ORDERS = [
  {
    id: 'PP-ATR-PO-450101', buyer: BUYER.name, division: 'Women Bottoms', season: 'SPRING 2027',
    style_number: '226-701125', product: 'PANT', po_number: 'PO-450101',
    description: 'Curvy Straight Leg Trouser', wash_type: 'Non-Wash (Garment Pressing)',
    order_qty: 4800, x_fty_date: wd(45), pp_sample_status: 'APPROVED',
    notes: 'Fit approved, PPS menyusul', remarks: '2nd FIT approved, pola petite diperbarui'
  },
  {
    id: 'PP-ATR-PO-450102', buyer: BUYER.name, division: 'Women Bottoms', season: 'SPRING 2027',
    style_number: '226-698410', product: 'SKIRT', po_number: 'PO-450102',
    description: 'Seasonless Stretch Pencil Skirt', wash_type: 'Soft Enzyme Wash',
    order_qty: 3600, x_fty_date: wd(35), pp_sample_status: 'APPROVED',
    notes: 'PPS approved', remarks: 'Bulk cutting dijadwalkan minggu depan'
  },
  {
    id: 'PP-ATR-PO-450103', buyer: BUYER.name, division: 'Women Jackets', season: 'SPRING 2027',
    style_number: '226-730101', product: 'BLAZER', po_number: 'PO-450103',
    description: 'Tweed Fringe Blazer', wash_type: 'Non-Wash',
    order_qty: 1800, x_fty_date: wd(40), pp_sample_status: 'PENDING',
    notes: 'PPS sedang dijahit', remarks: 'Menunggu PPS (SMP-ATR-2026-005)'
  },
  {
    id: 'PP-ATR-PO-450104', buyer: BUYER.name, division: 'Women Denim', season: 'SUMMER 2027',
    style_number: '226-746391', product: 'PANT', po_number: 'PO-450104',
    description: 'High Rise Wide Leg Jean', wash_type: 'Mid Indigo Stone Wash',
    order_qty: 5200, x_fty_date: wd(55), pp_sample_status: 'SUBMITTED',
    notes: 'SMS di proses washing', remarks: 'Shade band sudah dikirim ke buyer'
  },
  {
    id: 'PP-ATR-PO-450105', buyer: BUYER.name, division: 'Women Dresses', season: 'SUMMER 2027',
    style_number: '226-880455', product: 'DRESS', po_number: 'PO-450105',
    description: 'Belted Trench Dress', wash_type: 'Garment Dye + Softener',
    order_qty: 2400, x_fty_date: wd(60), pp_sample_status: 'PENDING',
    notes: 'Marker belum turun dari CAD', remarks: 'PPS prioritas P1'
  }
];

export const DEMO_DEFECT_AREAS = INITIAL_DEFECT_AREAS;
export const DEMO_DEFECT_TYPES = INITIAL_DEFECT_TYPES;

