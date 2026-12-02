import express from 'express';
import { query, isPostgres } from '../db.js';

const router = express.Router();

let tableChecked = false;
async function ensureTableExists() {
  if (tableChecked) return;
  try {
    if (isPostgres) {
      await query(`
        CREATE TABLE IF NOT EXISTS buyers (
          id VARCHAR(50) PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          brand_code VARCHAR(50) NOT NULL,
          country VARCHAR(100),
          contact_person VARCHAR(100),
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
      `);
    } else {
      await query(`
        CREATE TABLE IF NOT EXISTS \`buyers\` (
          \`id\` VARCHAR(50) NOT NULL PRIMARY KEY,
          \`name\` VARCHAR(255) NOT NULL,
          \`brand_code\` VARCHAR(50) NOT NULL,
          \`country\` VARCHAR(100) NULL,
          \`contact_person\` VARCHAR(100) NULL,
          \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
    }
    tableChecked = true;
  } catch (err) {
    console.warn('[Table Check Error - buyers]', err.message);
  }
}

export const DEFAULT_BUYERS_PRESET = [
  { id: 'BUY-UNIQ', name: 'UNIQLO (Fast Retailing)', brand_code: 'UQ', country: 'Jepang', contact_person: 'Kenji Takahashi' },
  { id: 'BUY-ZARA', name: 'ZARA (Inditex Group)', brand_code: 'ZARA', country: 'Spanyol', contact_person: 'Maria Rodriguez' },
  { id: 'BUY-HM', name: 'H&M (Hennes & Mauritz)', brand_code: 'HM', country: 'Swedia', contact_person: 'Johan Lindberg' },
  { id: 'BUY-NIKE', name: 'NIKE Apparel', brand_code: 'NKE', country: 'Amerika Serikat', contact_person: 'David Miller' },
  { id: 'BUY-LEVI', name: "LEVI STRAUSS & CO", brand_code: 'LSCO', country: 'Amerika Serikat', contact_person: 'Sarah Jenkins' },
  { id: 'BUY-GAP', name: 'GAP Inc (Old Navy, Banana Rep)', brand_code: 'GAP', country: 'Amerika Serikat', contact_person: 'Robert Chen' }
];

// GET /api/buyers
router.get('/', async (req, res) => {
  try {
    await ensureTableExists();
    const rows = await query('SELECT id, name, name AS buyer_name, brand_code, country, contact_person, created_at FROM buyers ORDER BY name ASC');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/buyers/seed-default
router.post('/seed-default', async (req, res) => {
  try {
    await ensureTableExists();
    let insertedCount = 0;
    for (const b of DEFAULT_BUYERS_PRESET) {
      const existing = await query('SELECT id FROM buyers WHERE id = ? OR name = ?', [b.id, b.name]);
      if (!existing || existing.length === 0) {
        await query(
          'INSERT INTO buyers (id, name, brand_code, country, contact_person) VALUES (?, ?, ?, ?, ?)',
          [b.id, b.name, b.brand_code, b.country, b.contact_person]
        );
        insertedCount++;
      }
    }
    const all = await query('SELECT id, name, name AS buyer_name, brand_code, country, contact_person, created_at FROM buyers ORDER BY name ASC');
    res.json({ 
      success: true, 
      message: `${insertedCount} master buyer standar berhasil dimuat ke database.`,
      data: all 
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/buyers
router.post('/', async (req, res) => {
  try {
    await ensureTableExists();
    const { id, name, brand_code, country, contact_person } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Nama buyer wajib diisi' });
    }
    const buyerId = (id && id.trim()) || `BUY-${Date.now().toString().slice(-4)}`;
    const brandCode = (brand_code && brand_code.trim()) || name.trim().slice(0, 4).toUpperCase();
    await query(
      'INSERT INTO buyers (id, name, brand_code, country, contact_person) VALUES (?, ?, ?, ?, ?)',
      [buyerId, name.trim(), brandCode, country?.trim() || null, contact_person?.trim() || null]
    );
    res.status(201).json({ 
      success: true, 
      message: 'Buyer berhasil ditambahkan ke database', 
      data: { 
        id: buyerId, 
        name: name.trim(), 
        buyer_name: name.trim(),
        brand_code: brandCode, 
        country: country?.trim() || null, 
        contact_person: contact_person?.trim() || null 
      } 
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/buyers/:id
router.put('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    const { name, brand_code, country, contact_person } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Nama buyer wajib diisi' });
    }
    const brandCode = brand_code?.trim() || name.trim().slice(0, 4).toUpperCase();
    await query(
      'UPDATE buyers SET name = ?, brand_code = ?, country = ?, contact_person = ? WHERE id = ?',
      [name.trim(), brandCode, country?.trim() || null, contact_person?.trim() || null, id]
    );
    res.json({ 
      success: true, 
      message: 'Buyer berhasil diperbarui',
      data: {
        id,
        name: name.trim(),
        buyer_name: name.trim(),
        brand_code: brandCode,
        country: country?.trim() || null,
        contact_person: contact_person?.trim() || null
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/buyers/:id
router.delete('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    // Check if buyer is used by sample_orders
    const inUse = await query('SELECT COUNT(*) as count FROM sample_orders WHERE buyer_id = ?', [id]);
    if (inUse[0]?.count > 0) {
      return res.status(400).json({ 
        success: false, 
        error: `Buyer tidak dapat dihapus karena sedang digunakan oleh ${inUse[0].count} sample order aktif.` 
      });
    }
    await query('DELETE FROM buyers WHERE id = ?', [id]);
    res.json({ success: true, message: 'Buyer berhasil dihapus dari database' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
