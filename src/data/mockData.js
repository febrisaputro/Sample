export const INITIAL_BUYERS = [
  { id: 'BUY-UNIQ', name: 'UNIQLO (Fast Retailing)', buyer_name: 'UNIQLO (Fast Retailing)', brand_code: 'UQ', country: 'Jepang', contact_person: 'Kenji Takahashi' },
  { id: 'BUY-ZARA', name: 'ZARA (Inditex Group)', buyer_name: 'ZARA (Inditex Group)', brand_code: 'ZARA', country: 'Spanyol', contact_person: 'Maria Rodriguez' },
  { id: 'BUY-HM', name: 'H&M (Hennes & Mauritz)', buyer_name: 'H&M (Hennes & Mauritz)', brand_code: 'HM', country: 'Swedia', contact_person: 'Johan Lindberg' },
  { id: 'BUY-NIKE', name: 'NIKE Apparel', buyer_name: 'NIKE Apparel', brand_code: 'NKE', country: 'Amerika Serikat', contact_person: 'David Miller' },
  { id: 'BUY-LEVI', name: "LEVI STRAUSS & CO", buyer_name: "LEVI STRAUSS & CO", brand_code: 'LSCO', country: 'Amerika Serikat', contact_person: 'Sarah Jenkins' },
  { id: 'BUY-GAP', name: 'GAP Inc (Old Navy, Banana Rep)', buyer_name: 'GAP Inc (Old Navy, Banana Rep)', brand_code: 'GAP', country: 'Amerika Serikat', contact_person: 'Robert Chen' }
];

export const INITIAL_SIZES = [];

export const INITIAL_PRODUCT_ITEMS = [];

export const INITIAL_OPERATORS = [];

export const INITIAL_SAMPLE_ORDERS = [
  {
    id: 'SMP-2026-001',
    sample_id: 'SMP-2026-001',
    buyer_id: 'BUY-UNIQ',
    buyer_name: 'UNIQLO (Fast Retailing)',
    style: 'UQ-CHINO-01',
    model: 'Men Slim Fit Chino Stretch Twill Pants',
    product_item: 'PANT',
    color: 'Khaki Beige',
    size: '32',
    qty: 2,
    sample_type: '1ST_FIT',
    revision_round: 1,
    status: 'COMPLETED',
    received_sr: '2026-02-18',
    actual_sample_submit: '2026-02-28',
    actual_bbr_submit: '2026-03-02',
    is_marker_received: true,
    is_pattern_received: true,
    is_fabric_received: true,
    has_washing: true,
    created_at: '2026-02-18T08:00:00Z'
  },
  {
    id: 'SMP-2026-002',
    sample_id: 'SMP-2026-002',
    parent_sample_id: 'SMP-2026-001',
    buyer_id: 'BUY-UNIQ',
    buyer_name: 'UNIQLO (Fast Retailing)',
    style: 'UQ-CHINO-01',
    model: 'Men Slim Fit Chino Stretch Twill Pants',
    product_item: 'PANT',
    color: 'Khaki Beige',
    size: '32',
    qty: 2,
    sample_type: '2ND_FIT',
    revision_round: 2,
    status: 'COMPLETED',
    received_sr: '2026-03-10',
    actual_sample_submit: '2026-03-18',
    actual_bbr_submit: '2026-03-20',
    is_marker_received: true,
    is_pattern_received: true,
    is_fabric_received: true,
    has_washing: true,
    created_at: '2026-03-10T08:00:00Z'
  },
  {
    id: 'SMP-2026-003',
    sample_id: 'SMP-2026-003',
    buyer_id: 'BUY-ZARA',
    buyer_name: 'ZARA (Inditex Group)',
    style: 'ZR-BERM-202',
    model: 'High Waist Denim Bermuda Short with Raw Hem',
    product_item: 'SHORT',
    color: 'Bleach Stone Blue',
    size: 'S',
    qty: 1,
    sample_type: '1ST_FIT',
    revision_round: 1,
    status: 'COMPLETED',
    received_sr: '2026-01-30',
    actual_sample_submit: '2026-02-10',
    actual_bbr_submit: '2026-02-12',
    is_marker_received: true,
    is_pattern_received: true,
    is_fabric_received: true,
    has_washing: true,
    created_at: '2026-01-30T09:00:00Z'
  },
  {
    id: 'SMP-2026-004',
    sample_id: 'SMP-2026-004',
    parent_sample_id: 'SMP-2026-003',
    buyer_id: 'BUY-ZARA',
    buyer_name: 'ZARA (Inditex Group)',
    style: 'ZR-BERM-202',
    model: 'High Waist Denim Bermuda Short with Raw Hem',
    product_item: 'SHORT',
    color: 'Bleach Stone Blue',
    size: 'S',
    qty: 1,
    sample_type: '2ND_FIT',
    revision_round: 2,
    status: 'SEWING',
    received_sr: '2026-02-24',
    actual_sample_submit: '2026-03-05',
    actual_bbr_submit: '2026-03-07',
    is_marker_received: true,
    is_pattern_received: true,
    is_fabric_received: true,
    has_washing: true,
    created_at: '2026-02-24T09:00:00Z'
  },
  {
    id: 'SMP-2026-005',
    sample_id: 'SMP-2026-005',
    buyer_id: 'BUY-LEVI',
    buyer_name: 'LEVI STRAUSS & CO',
    style: 'LS-501-RIGID',
    model: '501 Straight Leg 14oz Rigid Indigo Denim',
    product_item: 'PANT',
    color: 'Dark Indigo Resin',
    size: '34',
    qty: 2,
    sample_type: '1ST_FIT',
    revision_round: 1,
    status: 'COMPLETED',
    received_sr: '2026-02-04',
    actual_sample_submit: '2026-02-16',
    actual_bbr_submit: '2026-02-18',
    is_marker_received: true,
    is_pattern_received: true,
    is_fabric_received: true,
    has_washing: true,
    created_at: '2026-02-04T08:30:00Z'
  }
];

export const INITIAL_QC_INSPECTIONS = [];

export const INITIAL_BUYER_FEEDBACKS = [
  {
    feedback_id: 'FB-2026-001',
    sample_id: 'SMP-2026-001',
    feedback_date: '2026-03-05',
    reviewer_name: 'Kenji Takahashi (Tokyo QA)',
    decision: 'APPROVED',
    buyer_comments: '1st FIT approved with minor adjustment on back pocket flap size (+0.5cm). Proceed 2nd FIT.',
    remarks: 'Pola sudah diperbarui CAD'
  },
  {
    feedback_id: 'FB-2026-002',
    sample_id: 'SMP-2026-002',
    feedback_date: '2026-03-24',
    reviewer_name: 'Kenji Takahashi (Tokyo QA)',
    decision: 'APPROVED',
    buyer_comments: '2nd FIT sample officially approved. Fit standard passed, proceed to PP Sample.',
    remarks: 'Ready for Bulk Production'
  },
  {
    feedback_id: 'FB-2026-003',
    sample_id: 'SMP-2026-003',
    feedback_date: '2026-02-16',
    reviewer_name: 'Maria Rodriguez (Inditex Spain)',
    decision: 'REVISE',
    buyer_comments: 'Waist circumference loose by 1.2cm. Resubmit 2nd FIT sample with adjusted waistband curvature.',
    requires_resample: true,
    remarks: 'Resample 2nd FIT dikirim 05 Mar'
  },
  {
    feedback_id: 'FB-2026-004',
    sample_id: 'SMP-2026-005',
    feedback_date: '2026-02-23',
    reviewer_name: 'Sarah Jenkins (SF Levi Design)',
    decision: 'APPROVED',
    buyer_comments: 'Handfeel and wash shade standard passed. Shrinkage report verified. Approved for bulk.',
    remarks: 'Fabric booking confirmed'
  }
];

export const INITIAL_DEFECT_AREAS = [
  { id: 'DA-COLLAR', area_name: 'Collar (Kerah)', category: 'ATASAN/TOP', description: 'Area daun kerah, kaki kerah, dan lingkar leher' },
  { id: 'DA-CUFF', area_name: 'Cuff (Manset Lengan)', category: 'ATASAN/TOP', description: 'Area manset pergelangan tangan kemeja/jaket' },
  { id: 'DA-SLEEVE', area_name: 'Sleeve (Lengan)', category: 'ATASAN/TOP', description: 'Area lengan kanan dan kiri' },
  { id: 'DA-PLACKET', area_name: 'Placket (Belahan Kancing)', category: 'ATASAN/TOP', description: 'Area kancing depan atau bukaan polo/kemeja' },
  { id: 'DA-POCKET', area_name: 'Pocket (Saku / Kantong)', category: 'GENERAL', description: 'Area kantong dada, saku celana depan/belakang' },
  { id: 'DA-BOTTOM-HEM', area_name: 'Bottom Hem (Kelim Bawah)', category: 'GENERAL', description: 'Area lipatan jahitan kelim ujung bawah garmen' },
  { id: 'DA-SIDE-SEAM', area_name: 'Side Seam (Jahitan Samping)', category: 'GENERAL', description: 'Jahitan samping badan kanan dan kiri' },
  { id: 'DA-WAISTBAND', area_name: 'Waistband (Ban Pinggang)', category: 'BAWAHAN/BOTTOM', description: 'Ban pinggang celana atau rok' },
  { id: 'DA-ARMHOLE', area_name: 'Armhole (Kerung Lengan)', category: 'ATASAN/TOP', description: 'Area sambungan kerung lengan ke badan' },
  { id: 'DA-SHOULDER', area_name: 'Shoulder (Bahu)', category: 'ATASAN/TOP', description: 'Jahitan bahu kanan dan kiri' },
  { id: 'DA-FRONT-BODY', area_name: 'Front Body (Badan Depan)', category: 'GENERAL', description: 'Area panel kain badan depan' },
  { id: 'DA-BACK-BODY', area_name: 'Back Body (Badan Belakang)', category: 'GENERAL', description: 'Area panel kain badan belakang / yoke' },
  { id: 'DA-ZIPPER', area_name: 'Zipper Area (Resleting)', category: 'GENERAL', description: 'Jahitan resleting depan, kantong, atau fly celana' },
  { id: 'DA-NECKLINE', area_name: 'Neckline (Kerung Leher)', category: 'ATASAN/TOP', description: 'Rib leher kaos oblong atau lingkar leher' },
  { id: 'DA-INSEAM', area_name: 'Inseam / Outseam (Pesak Celana)', category: 'BAWAHAN/BOTTOM', description: 'Jahitan dalam kaki celana dan pesak/crotch' }
];

export const INITIAL_DEFECT_TYPES = [
  { id: 'DT-SKIPPED', defect_name: 'Skipped Stitch (Jahitan Loncat)', category: 'SEWING', default_severity: 'MAJOR', description: 'Benang jarum tidak mengait dengan benang sekoci/looper' },
  { id: 'DT-BROKEN', defect_name: 'Broken Stitch (Benang Putus)', category: 'SEWING', default_severity: 'MAJOR', description: 'Jahitan terputus di tengah lintasan jahit' },
  { id: 'DT-PUCKERING', defect_name: 'Puckering (Jahitan Mengkerut)', category: 'SEWING', default_severity: 'MINOR', description: 'Kain mengkerut di sepanjang garis jahitan akibat tarikan terlalu kencang' },
  { id: 'DT-OPEN-SEAM', defect_name: 'Open Seam (Jahitan Terbuka)', category: 'SEWING', default_severity: 'CRITICAL', description: 'Kampuh jahitan terbuka atau tidak tertangkap jarum' },
  { id: 'DT-OIL-STAIN', defect_name: 'Oil Stain (Noda Minyak Mesin)', category: 'FINISHING', default_severity: 'MAJOR', description: 'Noda oli atau pelumas dari mesin jahit pada kain garmen' },
  { id: 'DT-DIRTY', defect_name: 'Dirty Mark (Kotoran / Noda Debu)', category: 'FINISHING', default_severity: 'MINOR', description: 'Noda kotor permukaan yang bisa dibersihkan' },
  { id: 'DT-SHADING', defect_name: 'Shading / Belang Warna', category: 'FABRIC', default_severity: 'CRITICAL', description: 'Perbedaan gradasi warna antar panel kain potongan' },
  { id: 'DT-UNEVEN-WIDTH', defect_name: 'Uneven Width (Lebar Jahitan Tidak Rata)', category: 'SEWING', default_severity: 'MINOR', description: 'Jarak stik/kelim bergelombang atau tidak konsisten' },
  { id: 'DT-RAW-EDGE', defect_name: 'Raw Edge (Tiras Keluar / Obras Lepas)', category: 'SEWING', default_severity: 'MAJOR', description: 'Pinggiran kain bertiras keluar dari jahitan atau tepi obras' },
  { id: 'DT-NEEDLE-HOLE', defect_name: 'Needle Hole / Cut (Lubang Jarum / Bekas Tusukan)', category: 'FABRIC', default_severity: 'MAJOR', description: 'Kain robek atau berlubang akibat tusukan jarum yang tumpul' },
  { id: 'DT-TWISTED', defect_name: 'Twisted Seam (Jahitan Melintir)', category: 'SEWING', default_severity: 'MAJOR', description: 'Panel kain terpuntir atau tertarik saat proses jahit' },
  { id: 'DT-MISALIGNED-POCKET', defect_name: 'Misaligned Pocket (Saku Miring / Tidak Simetris)', category: 'SEWING', default_severity: 'MAJOR', description: 'Posisi saku tidak simetris kanan-kiri atau miring terhadap garis serat' },
  { id: 'DT-LOOSE-TENSION', defect_name: 'Loose Tension (Tegangan Benang Kendor)', category: 'SEWING', default_severity: 'MINOR', description: 'Jeratan benang bawah atau atas longgar membentuk gelungan' },
  { id: 'DT-HI-LOW-HEM', defect_name: 'Hi-Low Hem (Kelim Tinggi Sebelah)', category: 'SEWING', default_severity: 'MAJOR', description: 'Ujung keliman bawah tidak rata antara depan dan belakang' },
  { id: 'DT-FABRIC-DEFECT', defect_name: 'Fabric Defect (Cacat Tenun / Rajut Kain)', category: 'FABRIC', default_severity: 'CRITICAL', description: 'Benang tebal, bolong, garis benang hilang dari asal kain' },
  { id: 'DT-LABEL-SLANTED', defect_name: 'Misaligned Label (Main Label / Care Label Miring)', category: 'SEWING', default_severity: 'MINOR', description: 'Pemasangan label terbalik, miring, atau melenceng dari titik penanda' }
];

export const INITIAL_SCAN_LOGS = [];

export const STAGES_CONFIG = [
  { id: 'DRAFT', label: 'Material Prep', color: '#64748b', bg: '#f1f5f9', border: '#cbd5e1' },
  { id: 'CUTTING', label: 'Cutting Bay', color: '#0284c7', bg: '#e0f2fe', border: '#7dd3fc' },
  { id: 'PRINT_EMBRO', label: 'Print / Embro', color: '#7c3aed', bg: '#ede9fe', border: '#c4b5fd' },
  { id: 'SEWING', label: 'Sewing Line', color: '#f59e0b', bg: '#fef3c7', border: '#fcd34d' },
  { id: 'WASHING', label: 'Washing / Dye', color: '#06b6d4', bg: '#cffafe', border: '#67e8f9' },
  { id: 'QC', label: 'QC Inspection', color: '#ec4899', bg: '#fce7f3', border: '#f9a8d4' },
  { id: 'COMPLETED', label: 'Completed', color: '#10b981', bg: '#d1fae5', border: '#6ee7b7' }
];

export const SAMPLE_STATUS_CONFIG = {
  DRAFT: { label: 'Material Prep', color: '#64748b' },
  CUTTING: { label: 'Cutting Bay', color: '#0284c7' },
  PRINT_EMBRO: { label: 'Print / Embro', color: '#7c3aed' },
  SEWING: { label: 'Sewing Line', color: '#f59e0b' },
  WASHING: { label: 'Washing / Dye', color: '#06b6d4' },
  QC: { label: 'QC Inspection', color: '#ec4899' },
  COMPLETED: { label: 'Completed', color: '#10b981' },
  ON_HOLD: { label: 'On Hold (Buyer)', color: '#f59e0b' },
  CANCELLED: { label: 'Cancelled (Buyer)', color: '#ef4444' }
};

export const SAMPLE_TYPES = [
  { id: '1ST_FIT', label: '1st Fit Sample' },
  { id: '2ND_FIT', label: '2nd Fit Revision' },
  { id: 'PP_SAMPLE', label: 'Pre-Production (PP)' },
  { id: 'TOP_SAMPLE', label: 'Top of Production (TOP)' },
  { id: 'SALES_SAMPLE', label: 'Sales / Showroom' },
  { id: 'COUNTER_SAMPLE', label: 'Counter Sample' },
  { id: 'PROTO', label: 'Proto Development' }
];

export const OPERATOR_SPECIALTIES = [
  'PROTO',
  'LR',
  'FIT/QR',
  'MA',
  'PPS',
  'GMT',
  'PHS',
  'SMS'
];

