import express from 'express';
import { query, isPostgres } from '../db.js';

const router = express.Router();

let tableChecked = false;
async function ensureTableExists() {
  if (tableChecked) return;
  if (isPostgres) {
    await query(`
      CREATE TABLE IF NOT EXISTS master_defect_areas (
        id VARCHAR(50) PRIMARY KEY,
        area_name VARCHAR(100) NOT NULL UNIQUE,
        category VARCHAR(50) DEFAULT 'GENERAL',
        description TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } else {
    await query(`
      CREATE TABLE IF NOT EXISTS \`master_defect_areas\` (
        \`id\` VARCHAR(50) NOT NULL PRIMARY KEY,
        \`area_name\` VARCHAR(100) NOT NULL UNIQUE,
        \`category\` VARCHAR(50) DEFAULT 'GENERAL',
        \`description\` TEXT NULL,
        \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }
  tableChecked = true;
}

// Preset standard garment areas
const DEFAULT_DEFECT_AREAS = [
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

// GET /api/defect-areas
router.get('/', async (req, res) => {
  try {
    await ensureTableExists();
    const rows = await query('SELECT * FROM master_defect_areas ORDER BY category ASC, area_name ASC');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/defect-areas
router.post('/', async (req, res) => {
  try {
    await ensureTableExists();
    const { id, area_name, category = 'GENERAL', description = '' } = req.body;
    if (!area_name || !area_name.trim()) {
      return res.status(400).json({ success: false, error: 'Nama area garment wajib diisi' });
    }

    const areaId = id || `DA-${Date.now().toString().slice(-4)}`;
    const upsertSql = isPostgres
      ? 'INSERT INTO master_defect_areas (id, area_name, category, description) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET area_name = EXCLUDED.area_name, category = EXCLUDED.category, description = EXCLUDED.description'
      : 'INSERT INTO master_defect_areas (id, area_name, category, description) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE area_name = VALUES(area_name), category = VALUES(category), description = VALUES(description)';
    await query(upsertSql, [areaId, area_name.trim(), category, description.trim()]);

    const [created] = await query('SELECT * FROM master_defect_areas WHERE id = ?', [areaId]);
    res.status(201).json({ success: true, message: 'Area garment berhasil ditambahkan', data: created });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/defect-areas/:id
router.put('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    const { area_name, category = 'GENERAL', description = '' } = req.body;

    if (!area_name || !area_name.trim()) {
      return res.status(400).json({ success: false, error: 'Nama area garment wajib diisi' });
    }

    await query(
      'UPDATE master_defect_areas SET area_name = ?, category = ?, description = ? WHERE id = ?',
      [area_name.trim(), category, description.trim(), id]
    );

    const [updated] = await query('SELECT * FROM master_defect_areas WHERE id = ?', [id]);
    res.json({ success: true, message: 'Area garment berhasil diupdate', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/defect-areas/:id
router.delete('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    await query('DELETE FROM master_defect_areas WHERE id = ?', [id]);
    res.json({ success: true, message: 'Area garment berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/defect-areas/seed-default
router.post('/seed-default', async (req, res) => {
  try {
    await ensureTableExists();
    const upsertSql = isPostgres
      ? 'INSERT INTO master_defect_areas (id, area_name, category, description) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET area_name = EXCLUDED.area_name, category = EXCLUDED.category, description = EXCLUDED.description'
      : 'INSERT INTO master_defect_areas (id, area_name, category, description) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE area_name = VALUES(area_name), category = VALUES(category), description = VALUES(description)';
    for (const item of DEFAULT_DEFECT_AREAS) {
      await query(upsertSql, [item.id, item.area_name, item.category, item.description]);
    }

    const rows = await query('SELECT * FROM master_defect_areas ORDER BY category ASC, area_name ASC');
    res.json({
      success: true,
      message: `${DEFAULT_DEFECT_AREAS.length} preset area garment standar pabrik berhasil dimuat`,
      data: rows
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
