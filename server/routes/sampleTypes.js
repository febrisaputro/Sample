import express from 'express';
import { query, isPostgres } from '../db.js';

const router = express.Router();

let tableChecked = false;
async function ensureTableExists() {
  if (tableChecked) return;
  try {
    if (isPostgres) {
      await query(`
        CREATE TABLE IF NOT EXISTS sample_types (
          id VARCHAR(50) PRIMARY KEY,
          type_code VARCHAR(50) NOT NULL UNIQUE,
          type_name VARCHAR(100) NOT NULL,
          description TEXT,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
      `);
    } else {
      await query(`
        CREATE TABLE IF NOT EXISTS \`sample_types\` (
          \`id\` VARCHAR(50) NOT NULL PRIMARY KEY,
          \`type_code\` VARCHAR(50) NOT NULL UNIQUE,
          \`type_name\` VARCHAR(100) NOT NULL,
          \`description\` TEXT NULL,
          \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
    }
    tableChecked = true;
  } catch (err) {
    console.warn('[Table Check Error]', err.message);
  }
}

// GET /api/sample-types
router.get('/', async (req, res) => {
  try {
    await ensureTableExists();
    const rows = await query('SELECT * FROM sample_types ORDER BY type_name ASC');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/sample-types
router.post('/', async (req, res) => {
  try {
    await ensureTableExists();
    const { id, type_code, type_name, description } = req.body;
    if (!type_name || !type_name.trim()) {
      return res.status(400).json({ success: false, error: 'Nama jenis sample wajib diisi' });
    }

    const cleanName = type_name.trim();
    const cleanCode = (type_code && type_code.trim()) 
      ? type_code.trim().toUpperCase().replace(/\s+/g, '_')
      : cleanName.toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 20);

    const typeId = (id && id.trim()) || `ST-${Date.now().toString().slice(-4)}`;

    await query(
      'INSERT INTO sample_types (id, type_code, type_name, description) VALUES (?, ?, ?, ?)',
      [typeId, cleanCode, cleanName, description?.trim() || null]
    );

    res.status(201).json({
      success: true,
      message: 'Jenis sample berhasil ditambahkan',
      data: { id: typeId, type_code: cleanCode, type_name: cleanName, description: description?.trim() || null }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/sample-types/:id
router.put('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    const { type_code, type_name, description } = req.body;
    if (!type_name || !type_name.trim()) {
      return res.status(400).json({ success: false, error: 'Nama jenis sample wajib diisi' });
    }

    const cleanName = type_name.trim();
    const cleanCode = (type_code && type_code.trim())
      ? type_code.trim().toUpperCase().replace(/\s+/g, '_')
      : cleanName.toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 20);

    await query(
      'UPDATE sample_types SET type_code = ?, type_name = ?, description = ? WHERE id = ?',
      [cleanCode, cleanName, description?.trim() || null, id]
    );

    res.json({ success: true, message: 'Jenis sample berhasil diperbarui' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/sample-types/:id
router.delete('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;

    // Check if sample type is used by sample_orders
    const [typeRow] = await query('SELECT type_code FROM sample_types WHERE id = ?', [id]);
    if (typeRow) {
      const inUse = await query('SELECT COUNT(*) as count FROM sample_orders WHERE sample_type = ?', [typeRow.type_code]);
      if (inUse[0]?.count > 0) {
        return res.status(400).json({
          success: false,
          error: `Jenis sample tidak dapat dihapus karena sedang digunakan oleh ${inUse[0].count} sample order.`
        });
      }
    }

    await query('DELETE FROM sample_types WHERE id = ?', [id]);
    res.json({ success: true, message: 'Jenis sample berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
