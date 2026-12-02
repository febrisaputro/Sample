import express from 'express';
import { query, isPostgres, boolParam } from '../db.js';
import { syncActiveSampleSchedulesInDb } from './sampleOrders.js';

const router = express.Router();

function formatOperatorRow(r) {
  if (!r) return r;
  return {
    ...r,
    is_available: Boolean(r.is_available),
    specialties: typeof r.specialties === 'string' ? JSON.parse(r.specialties) : (r.specialties || [])
  };
}

let tableChecked = false;
async function ensureTableExists() {
  if (tableChecked) return;
  try {
    if (isPostgres) {
      await query(`
        CREATE TABLE IF NOT EXISTS operators (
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
      `);
    } else {
      await query(`
        CREATE TABLE IF NOT EXISTS \`operators\` (
          \`id\` VARCHAR(50) NOT NULL PRIMARY KEY,
          \`operator_id\` VARCHAR(50) NOT NULL UNIQUE,
          \`name\` VARCHAR(255) NOT NULL,
          \`skill_level\` VARCHAR(50) DEFAULT 'INTERMEDIATE',
          \`specialties\` JSON NULL,
          \`is_available\` BOOLEAN DEFAULT TRUE,
          \`daily_capacity_minutes\` INT DEFAULT 480,
          \`current_active_task\` VARCHAR(50) NULL,
          \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
    }
    tableChecked = true;
  } catch (err) {
    console.warn('[Table Check Error - operators]', err.message);
  }
}

const ALL_SAMPLE_TYPES = ['PROTO', 'LR', 'FIT/QR', 'MA', 'PPS', 'GMT', 'PHS', 'SMS'];
const NON_FIT_PPS = ['PROTO', 'LR', 'MA', 'GMT', 'PHS', 'SMS'];
const GMT_MA_PROTO = ['GMT', 'MA', 'PROTO'];
const GMT_MA = ['GMT', 'MA'];

const DEFAULT_OPERATORS_PRESET = [
  { operator_id: 'OP-001', name: 'Nanik', skill_level: 'INTERMEDIATE', specialties: ALL_SAMPLE_TYPES, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-002', name: 'Siti', skill_level: 'INTERMEDIATE', specialties: ALL_SAMPLE_TYPES, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-003', name: 'Ika', skill_level: 'INTERMEDIATE', specialties: ALL_SAMPLE_TYPES, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-004', name: 'Inun', skill_level: 'INTERMEDIATE', specialties: ALL_SAMPLE_TYPES, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-005', name: 'Tina', skill_level: 'INTERMEDIATE', specialties: NON_FIT_PPS, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-006', name: 'Alfi', skill_level: 'INTERMEDIATE', specialties: GMT_MA_PROTO, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-007', name: 'Enjel', skill_level: 'JUNIOR', specialties: GMT_MA, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-008', name: 'Aisah', skill_level: 'SENIOR', specialties: ALL_SAMPLE_TYPES, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-009', name: 'Wini', skill_level: 'INTERMEDIATE', specialties: NON_FIT_PPS, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-010', name: 'Noviana', skill_level: 'INTERMEDIATE', specialties: ALL_SAMPLE_TYPES, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-011', name: 'Titis', skill_level: 'INTERMEDIATE', specialties: ALL_SAMPLE_TYPES, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-012', name: 'Farhan', skill_level: 'JUNIOR', specialties: GMT_MA, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-013', name: 'Girly', skill_level: 'INTERMEDIATE', specialties: ALL_SAMPLE_TYPES, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-014', name: 'Retno', skill_level: 'INTERMEDIATE', specialties: NON_FIT_PPS, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-015', name: 'Harti', skill_level: 'INTERMEDIATE', specialties: ALL_SAMPLE_TYPES, daily_capacity_minutes: 480, is_available: true },
  { operator_id: 'OP-016', name: 'Ayu', skill_level: 'SENIOR', specialties: ALL_SAMPLE_TYPES, daily_capacity_minutes: 480, is_available: true }
];

// GET /api/operators
router.get('/', async (req, res) => {
  try {
    await ensureTableExists();
    const rows = await query('SELECT * FROM operators ORDER BY operator_id ASC');
    const formatted = rows.map(formatOperatorRow);
    res.json({ success: true, data: formatted });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/operators
router.post('/', async (req, res) => {
  try {
    await ensureTableExists();
    const { operator_id, name, skill_level = 'INTERMEDIATE', specialties = [], daily_capacity_minutes = 480, is_available = true } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Nama operator wajib diisi' });
    }
    const cleanName = name.trim();
    const opId = operator_id && operator_id.trim() ? operator_id.trim() : `OP-${Date.now().toString().slice(-4)}`;

    // Check duplicate ID
    const existing = await query('SELECT id FROM operators WHERE operator_id = ? OR id = ?', [opId, opId]);
    if (existing && existing.length > 0) {
      return res.status(400).json({ success: false, error: `Operator dengan ID "${opId}" sudah terdaftar` });
    }

    const specialtiesJson = JSON.stringify(Array.isArray(specialties) ? specialties : [specialties]);
    await query(
      'INSERT INTO operators (id, operator_id, name, skill_level, specialties, is_available, daily_capacity_minutes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [opId, opId, cleanName, skill_level, specialtiesJson, boolParam(is_available), Number(daily_capacity_minutes) || 480]
    );

    await syncActiveSampleSchedulesInDb().catch(() => {});

    const [created] = await query('SELECT * FROM operators WHERE id = ?', [opId]);
    const formatted = formatOperatorRow(created);

    res.status(201).json({ success: true, data: formatted, message: 'Operator berhasil ditambahkan' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/operators/:id (Update Full Detail Operator)
router.put('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    const { name, skill_level, specialties, daily_capacity_minutes, is_available, current_active_task } = req.body;

    const [existing] = await query('SELECT * FROM operators WHERE id = ? OR operator_id = ?', [id, id]);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Operator tidak ditemukan' });
    }

    const updatedName = name !== undefined ? name.trim() : existing.name;
    const updatedSkill = skill_level !== undefined ? skill_level : existing.skill_level;
    const updatedSpecialties = specialties !== undefined 
      ? JSON.stringify(Array.isArray(specialties) ? specialties : [specialties])
      : (typeof existing.specialties === 'string' ? existing.specialties : JSON.stringify(existing.specialties || []));
    const updatedCapacity = daily_capacity_minutes !== undefined ? Number(daily_capacity_minutes) : existing.daily_capacity_minutes;
    const updatedAvailable = is_available !== undefined ? boolParam(is_available) : boolParam(existing.is_available);
    const updatedTask = current_active_task !== undefined ? current_active_task : existing.current_active_task;

    await query(`
      UPDATE operators 
      SET name = ?, skill_level = ?, specialties = ?, daily_capacity_minutes = ?, is_available = ?, current_active_task = ?, updated_at = NOW()
      WHERE id = ? OR operator_id = ?
    `, [updatedName, updatedSkill, updatedSpecialties, updatedCapacity, updatedAvailable, updatedTask, id, id]);

    await syncActiveSampleSchedulesInDb().catch(() => {});

    const [updated] = await query('SELECT * FROM operators WHERE id = ? OR operator_id = ?', [id, id]);
    const formatted = formatOperatorRow(updated);

    res.json({ success: true, data: formatted, message: 'Data operator berhasil diperbarui' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/operators/:id
router.delete('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    await query('DELETE FROM operators WHERE id = ? OR operator_id = ?', [id, id]);
    await syncActiveSampleSchedulesInDb().catch(() => {});
    res.json({ success: true, message: 'Operator berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/operators/:id/availability
router.put('/:id/availability', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    const { is_available } = req.body;
    const availBool = Boolean(is_available);
    if (availBool) {
      await query(
        'UPDATE operators SET is_available = ?, current_active_task = NULL, updated_at = NOW() WHERE operator_id = ? OR id = ?',
        [boolParam(true), id, id]
      );
    } else {
      await query(
        'UPDATE operators SET is_available = ?, updated_at = NOW() WHERE operator_id = ? OR id = ?',
        [boolParam(false), id, id]
      );
    }
    await syncActiveSampleSchedulesInDb().catch(() => {});
    res.json({ success: true, message: 'Operator availability updated' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/operators/seed
router.post('/seed', async (req, res) => {
  try {
    await ensureTableExists();
    let inserted = 0;
    for (const op of DEFAULT_OPERATORS_PRESET) {
      const existing = await query('SELECT id FROM operators WHERE operator_id = ?', [op.operator_id]);
      if (!existing || existing.length === 0) {
        await query(
          'INSERT INTO operators (id, operator_id, name, skill_level, specialties, is_available, daily_capacity_minutes) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [op.operator_id, op.operator_id, op.name, op.skill_level, JSON.stringify(op.specialties), boolParam(op.is_available), op.daily_capacity_minutes]
        );
        inserted++;
      }
    }

    await syncActiveSampleSchedulesInDb().catch(() => {});

    const rows = await query('SELECT * FROM operators ORDER BY operator_id ASC');
    const formatted = rows.map(formatOperatorRow);

    res.json({ 
      success: true, 
      message: `Berhasil memuat ${inserted} operator standar ke database`, 
      data: formatted 
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

