import express from 'express';
import { query, isPostgres } from '../db.js';

const router = express.Router();

let tableChecked = false;
async function ensureTableExists() {
  if (tableChecked) return;
  try {
    if (isPostgres) {
      await query(`
        CREATE TABLE IF NOT EXISTS product_items (
          id VARCHAR(50) PRIMARY KEY,
          item_code VARCHAR(50) NOT NULL UNIQUE,
          item_name VARCHAR(100) NOT NULL,
          category VARCHAR(50) DEFAULT 'BOTTOM',
          description VARCHAR(255),
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
      `);
    } else {
      await query(`
        CREATE TABLE IF NOT EXISTS \`product_items\` (
          \`id\` VARCHAR(50) NOT NULL PRIMARY KEY,
          \`item_code\` VARCHAR(50) NOT NULL UNIQUE,
          \`item_name\` VARCHAR(100) NOT NULL,
          \`category\` VARCHAR(50) DEFAULT 'BOTTOM',
          \`description\` VARCHAR(255) NULL,
          \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
    }
    tableChecked = true;
  } catch (err) {
    console.warn('[Table Check Error - product_items]', err.message);
  }
}

const DEFAULT_PRODUCT_ITEMS = [
  { id: 'ITM-01', item_code: 'PANT', item_name: 'Pants / Celana Panjang', category: 'BOTTOM', description: 'Celana panjang garment formal maupun kasual' },
  { id: 'ITM-02', item_code: 'SHORT', item_name: 'Shorts / Celana Pendek', category: 'BOTTOM', description: 'Celana pendek kasual, chino short, boardshort' },
  { id: 'ITM-03', item_code: 'SKIRT', item_name: 'Skirt / Rok', category: 'BOTTOM', description: 'Rok wanita midi, mini, maxi, pleated' },
  { id: 'ITM-04', item_code: 'SHIRT', item_name: 'Shirt / Kemeja', category: 'TOP', description: 'Kemeja lengan panjang dan pendek' },
  { id: 'ITM-05', item_code: 'T-SHIRT', item_name: 'T-Shirt / Kaos Oblong', category: 'TOP', description: 'Kaos oblong round neck, v-neck' },
  { id: 'ITM-06', item_code: 'POLO', item_name: 'Polo Shirt / Kaos Wangki', category: 'TOP', description: 'Kaos berkerah dengan kancing' },
  { id: 'ITM-07', item_code: 'JACKET', item_name: 'Jacket / Jaket', category: 'OUTERWEAR', description: 'Jaket bomber, windbreaker, denim' },
  { id: 'ITM-08', item_code: 'HOODIE', item_name: 'Hoodie / Sweater', category: 'OUTERWEAR', description: 'Hoodie pullover, zipper hoodie, crewneck' },
  { id: 'ITM-09', item_code: 'DRESS', item_name: 'Dress / Gaun', category: 'ONE_PIECE', description: 'Gaun terusan wanita, one piece dress' },
  { id: 'ITM-10', item_code: 'BLAZER', item_name: 'Blazer / Jas', category: 'OUTERWEAR', description: 'Jas dan blazer semi-formal / formal' }
];

// GET /api/product-items
router.get('/', async (req, res) => {
  try {
    await ensureTableExists();
    const rows = await query('SELECT * FROM product_items ORDER BY item_code ASC');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/product-items
router.post('/', async (req, res) => {
  try {
    await ensureTableExists();
    const { id, item_code, item_name, category, description } = req.body;
    if (!item_code || !item_code.trim()) {
      return res.status(400).json({ success: false, error: 'Kode Item / Product (misal: PANT, SHORT) wajib diisi' });
    }
    if (!item_name || !item_name.trim()) {
      return res.status(400).json({ success: false, error: 'Nama Item / Product wajib diisi' });
    }

    const cleanCode = item_code.trim().toUpperCase().replace(/\s+/g, '_');
    const cleanName = item_name.trim();
    const cleanCategory = category ? category.trim() : 'BOTTOM';
    const itemId = (id && id.trim()) || `ITM-${Date.now().toString().slice(-4)}`;

    // Check duplicate item_code
    const existing = await query('SELECT id FROM product_items WHERE item_code = ?', [cleanCode]);
    if (existing && existing.length > 0) {
      return res.status(400).json({ success: false, error: `Kode Item "${cleanCode}" sudah terdaftar di database` });
    }

    await query(
      'INSERT INTO product_items (id, item_code, item_name, category, description) VALUES (?, ?, ?, ?, ?)',
      [itemId, cleanCode, cleanName, cleanCategory, description?.trim() || null]
    );

    const [created] = await query('SELECT * FROM product_items WHERE id = ?', [itemId]);
    res.status(201).json({ success: true, data: created, message: 'Item / Product berhasil ditambahkan' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/product-items/:id
router.put('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    const { item_code, item_name, category, description } = req.body;

    if (!item_name || !item_name.trim()) {
      return res.status(400).json({ success: false, error: 'Nama Item / Product wajib diisi' });
    }

    const cleanCode = item_code ? item_code.trim().toUpperCase().replace(/\s+/g, '_') : null;
    const cleanName = item_name.trim();
    const cleanCategory = category ? category.trim() : 'BOTTOM';

    // Check duplicate code on other record
    if (cleanCode) {
      const existing = await query('SELECT id FROM product_items WHERE item_code = ? AND id != ?', [cleanCode, id]);
      if (existing && existing.length > 0) {
        return res.status(400).json({ success: false, error: `Kode Item "${cleanCode}" sudah digunakan oleh data lain` });
      }
    }

    await query(
      'UPDATE product_items SET item_code = COALESCE(?, item_code), item_name = ?, category = ?, description = ? WHERE id = ?',
      [cleanCode, cleanName, cleanCategory, description?.trim() || null, id]
    );

    const [updated] = await query('SELECT * FROM product_items WHERE id = ?', [id]);
    res.json({ success: true, data: updated, message: 'Item / Product berhasil diperbarui' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/product-items/:id
router.delete('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;

    const [target] = await query('SELECT * FROM product_items WHERE id = ?', [id]);
    if (!target) {
      return res.status(404).json({ success: false, error: 'Data Item / Product tidak ditemukan' });
    }

    // Check if in use in sample_orders
    const inUse = await query('SELECT COUNT(*) as count FROM sample_orders WHERE product_item = ?', [target.item_code]);
    if (inUse && inUse[0] && inUse[0].count > 0) {
      return res.status(400).json({ 
        success: false, 
        error: `Item "${target.item_code}" sedang digunakan oleh ${inUse[0].count} sample order dan tidak dapat dihapus.` 
      });
    }

    await query('DELETE FROM product_items WHERE id = ?', [id]);
    res.json({ success: true, message: `Item / Product "${target.item_code}" berhasil dihapus` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/product-items/seed - Seed default items
router.post('/seed', async (req, res) => {
  try {
    await ensureTableExists();
    let insertedCount = 0;

    for (const item of DEFAULT_PRODUCT_ITEMS) {
      const existing = await query('SELECT id FROM product_items WHERE item_code = ?', [item.item_code]);
      if (!existing || existing.length === 0) {
        await query(
          'INSERT INTO product_items (id, item_code, item_name, category, description) VALUES (?, ?, ?, ?, ?)',
          [item.id, item.item_code, item.item_name, item.category, item.description]
        );
        insertedCount++;
      }
    }

    const all = await query('SELECT * FROM product_items ORDER BY item_code ASC');
    res.json({ 
      success: true, 
      message: `Berhasil menambahkan ${insertedCount} item preset baru ke database`,
      data: all 
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
