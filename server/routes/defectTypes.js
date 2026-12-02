import express from 'express';
import { query, isPostgres } from '../db.js';

const router = express.Router();

let tableChecked = false;
async function ensureTableExists() {
  if (tableChecked) return;
  if (isPostgres) {
    await query(`
      CREATE TABLE IF NOT EXISTS master_defect_types (
        id VARCHAR(50) PRIMARY KEY,
        defect_name VARCHAR(150) NOT NULL UNIQUE,
        category VARCHAR(50) DEFAULT 'SEWING',
        default_severity VARCHAR(20) DEFAULT 'MINOR',
        description TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } else {
    await query(`
      CREATE TABLE IF NOT EXISTS \`master_defect_types\` (
        \`id\` VARCHAR(50) NOT NULL PRIMARY KEY,
        \`defect_name\` VARCHAR(100) NOT NULL UNIQUE,
        \`category\` VARCHAR(50) DEFAULT 'SEWING',
        \`default_severity\` VARCHAR(20) DEFAULT 'MINOR',
        \`description\` TEXT NULL,
        \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }
  tableChecked = true;
}

// Preset standard garment defect types
const DEFAULT_DEFECT_TYPES = [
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

// GET /api/defect-types
router.get('/', async (req, res) => {
  try {
    await ensureTableExists();
    const rows = await query('SELECT * FROM master_defect_types ORDER BY category ASC, defect_name ASC');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/defect-types
router.post('/', async (req, res) => {
  try {
    await ensureTableExists();
    const { id, defect_name, category = 'SEWING', default_severity = 'MINOR', description = '' } = req.body;
    if (!defect_name || !defect_name.trim()) {
      return res.status(400).json({ success: false, error: 'Nama jenis defect wajib diisi' });
    }

    const defectId = id || `DT-${Date.now().toString().slice(-4)}`;
    const upsertSql = isPostgres
      ? 'INSERT INTO master_defect_types (id, defect_name, category, default_severity, description) VALUES (?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET defect_name = EXCLUDED.defect_name, category = EXCLUDED.category, default_severity = EXCLUDED.default_severity, description = EXCLUDED.description'
      : 'INSERT INTO master_defect_types (id, defect_name, category, default_severity, description) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE defect_name = VALUES(defect_name), category = VALUES(category), default_severity = VALUES(default_severity), description = VALUES(description)';
    await query(upsertSql, [defectId, defect_name.trim(), category, default_severity, description.trim()]);

    const [created] = await query('SELECT * FROM master_defect_types WHERE id = ?', [defectId]);
    res.status(201).json({ success: true, message: 'Jenis defect berhasil ditambahkan', data: created });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/defect-types/:id
router.put('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    const { defect_name, category = 'SEWING', default_severity = 'MINOR', description = '' } = req.body;

    if (!defect_name || !defect_name.trim()) {
      return res.status(400).json({ success: false, error: 'Nama jenis defect wajib diisi' });
    }

    await query(
      'UPDATE master_defect_types SET defect_name = ?, category = ?, default_severity = ?, description = ? WHERE id = ?',
      [defect_name.trim(), category, default_severity, description.trim(), id]
    );

    const [updated] = await query('SELECT * FROM master_defect_types WHERE id = ?', [id]);
    res.json({ success: true, message: 'Jenis defect berhasil diupdate', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/defect-types/:id
router.delete('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    await query('DELETE FROM master_defect_types WHERE id = ?', [id]);
    res.json({ success: true, message: 'Jenis defect berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/defect-types/seed-default
router.post('/seed-default', async (req, res) => {
  try {
    await ensureTableExists();
    const upsertSql = isPostgres
      ? 'INSERT INTO master_defect_types (id, defect_name, category, default_severity, description) VALUES (?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET defect_name = EXCLUDED.defect_name, category = EXCLUDED.category, default_severity = EXCLUDED.default_severity, description = EXCLUDED.description'
      : 'INSERT INTO master_defect_types (id, defect_name, category, default_severity, description) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE defect_name = VALUES(defect_name), category = VALUES(category), default_severity = VALUES(default_severity), description = VALUES(description)';
    for (const item of DEFAULT_DEFECT_TYPES) {
      await query(upsertSql, [item.id, item.defect_name, item.category, item.default_severity, item.description]);
    }

    const rows = await query('SELECT * FROM master_defect_types ORDER BY category ASC, defect_name ASC');
    res.json({
      success: true,
      message: `${DEFAULT_DEFECT_TYPES.length} preset jenis defect/cacat standar QC berhasil dimuat`,
      data: rows
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
