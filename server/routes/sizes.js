import express from 'express';
import { query, isPostgres } from '../db.js';

const router = express.Router();

let tableChecked = false;
async function ensureTableExists() {
  if (tableChecked) return;
  try {
    if (isPostgres) {
      await query(`
        CREATE TABLE IF NOT EXISTS sizes (
          id VARCHAR(50) PRIMARY KEY,
          size_name VARCHAR(50) NOT NULL UNIQUE,
          category VARCHAR(50) DEFAULT 'STANDARD',
          sort_order INTEGER DEFAULT 0,
          description VARCHAR(255),
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
      `);
    } else {
      await query(`
        CREATE TABLE IF NOT EXISTS \`sizes\` (
          \`id\` VARCHAR(50) NOT NULL PRIMARY KEY,
          \`size_name\` VARCHAR(50) NOT NULL UNIQUE,
          \`category\` VARCHAR(50) DEFAULT 'STANDARD',
          \`sort_order\` INT DEFAULT 0,
          \`description\` VARCHAR(255) NULL,
          \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
    }
    tableChecked = true;
  } catch (err) {
    console.warn('[Table Check Error - sizes]', err.message);
  }
}

// GET /api/sizes
router.get('/', async (req, res) => {
  try {
    await ensureTableExists();
    const rows = await query('SELECT * FROM sizes ORDER BY sort_order ASC, size_name ASC');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/sizes
router.post('/', async (req, res) => {
  try {
    await ensureTableExists();
    const { id, size_name, category, sort_order, description } = req.body;
    if (!size_name || !size_name.trim()) {
      return res.status(400).json({ success: false, error: 'Nama size / ukuran wajib diisi' });
    }

    const cleanName = size_name.trim().toUpperCase();
    const cleanCategory = category ? category.trim() : 'STANDARD';
    const cleanSort = sort_order !== undefined && sort_order !== '' ? parseInt(sort_order, 10) : 0;
    const sizeId = (id && id.trim()) || `SZ-${Date.now().toString().slice(-4)}`;

    // Check duplicate size_name
    const existing = await query('SELECT id FROM sizes WHERE size_name = ?', [cleanName]);
    if (existing && existing.length > 0) {
      return res.status(400).json({ success: false, error: `Ukuran "${cleanName}" sudah terdaftar di database` });
    }

    await query(
      'INSERT INTO sizes (id, size_name, category, sort_order, description) VALUES (?, ?, ?, ?, ?)',
      [sizeId, cleanName, cleanCategory, cleanSort, description?.trim() || null]
    );

    res.status(201).json({
      success: true,
      message: 'Master size berhasil ditambahkan',
      data: {
        id: sizeId,
        size_name: cleanName,
        category: cleanCategory,
        sort_order: cleanSort,
        description: description?.trim() || null
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/sizes/:id
router.put('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    const { size_name, category, sort_order, description } = req.body;
    if (!size_name || !size_name.trim()) {
      return res.status(400).json({ success: false, error: 'Nama size / ukuran wajib diisi' });
    }

    const cleanName = size_name.trim().toUpperCase();
    const cleanCategory = category ? category.trim() : 'STANDARD';
    const cleanSort = sort_order !== undefined && sort_order !== '' ? parseInt(sort_order, 10) : 0;

    // Check duplicate size_name for other IDs
    const duplicate = await query('SELECT id FROM sizes WHERE size_name = ? AND id != ?', [cleanName, id]);
    if (duplicate && duplicate.length > 0) {
      return res.status(400).json({ success: false, error: `Ukuran "${cleanName}" sudah terdaftar pada data lain` });
    }

    await query(
      'UPDATE sizes SET size_name = ?, category = ?, sort_order = ?, description = ? WHERE id = ?',
      [cleanName, cleanCategory, cleanSort, description?.trim() || null, id]
    );

    res.json({ success: true, message: 'Master size berhasil diperbarui' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/sizes/:id
router.delete('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;

    const [sizeRow] = await query('SELECT size_name FROM sizes WHERE id = ?', [id]);
    if (!sizeRow) {
      return res.status(404).json({ success: false, error: 'Master size tidak ditemukan' });
    }

    // Check if size is in use in sample_orders
    const inUse = await query('SELECT COUNT(*) as count FROM sample_orders WHERE size = ?', [sizeRow.size_name]);
    if (inUse && inUse[0] && inUse[0].count > 0) {
      return res.status(400).json({
        success: false,
        error: `Ukuran "${sizeRow.size_name}" tidak dapat dihapus karena sedang digunakan oleh ${inUse[0].count} sample order.`
      });
    }

    await query('DELETE FROM sizes WHERE id = ?', [id]);
    res.json({ success: true, message: 'Master size berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/sizes/seed-defaults (Quick seed for common standard garment sizes)
router.post('/seed-defaults', async (req, res) => {
  try {
    await ensureTableExists();
    const defaultSizes = [
      { name: 'XS', cat: 'Alpha (Atasan/Kaos)', sort: 1, desc: 'Extra Small' },
      { name: 'S', cat: 'Alpha (Atasan/Kaos)', sort: 2, desc: 'Small' },
      { name: 'M', cat: 'Alpha (Atasan/Kaos)', sort: 3, desc: 'Medium' },
      { name: 'L', cat: 'Alpha (Atasan/Kaos)', sort: 4, desc: 'Large' },
      { name: 'XL', cat: 'Alpha (Atasan/Kaos)', sort: 5, desc: 'Extra Large' },
      { name: 'XXL', cat: 'Alpha (Atasan/Kaos)', sort: 6, desc: 'Double Extra Large' },
      { name: '3XL', cat: 'Alpha (Atasan/Kaos)', sort: 7, desc: 'Triple Extra Large' },
      { name: '28', cat: 'Numeric (Bawahan/Celana)', sort: 10, desc: 'Waist 28 Inch' },
      { name: '30', cat: 'Numeric (Bawahan/Celana)', sort: 11, desc: 'Waist 30 Inch' },
      { name: '32', cat: 'Numeric (Bawahan/Celana)', sort: 12, desc: 'Waist 32 Inch' },
      { name: '34', cat: 'Numeric (Bawahan/Celana)', sort: 13, desc: 'Waist 34 Inch' },
      { name: '36', cat: 'Numeric (Bawahan/Celana)', sort: 14, desc: 'Waist 36 Inch' },
      { name: 'FREE SIZE', cat: 'All Size', sort: 20, desc: 'Universal / One Size' }
    ];

    let insertedCount = 0;
    for (const s of defaultSizes) {
      const existing = await query('SELECT id FROM sizes WHERE size_name = ?', [s.name]);
      if (!existing || existing.length === 0) {
        const szId = `SZ-${s.name.replace(/\s+/g, '')}`;
        await query(
          'INSERT INTO sizes (id, size_name, category, sort_order, description) VALUES (?, ?, ?, ?, ?)',
          [szId, s.name, s.cat, s.sort, s.desc]
        );
        insertedCount++;
      }
    }

    const rows = await query('SELECT * FROM sizes ORDER BY sort_order ASC, size_name ASC');
    res.json({
      success: true,
      message: `Berhasil memuat ${insertedCount} ukuran standar baru.`,
      data: rows
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
