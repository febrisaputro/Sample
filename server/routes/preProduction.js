import express from 'express';
import { query, isPostgres } from '../db.js';

const router = express.Router();

let tableChecked = false;
async function ensureTableExists() {
  if (tableChecked) return;
  try {
    if (isPostgres) {
      await query(`
        CREATE TABLE IF NOT EXISTS pre_production_orders (
          id VARCHAR(60) PRIMARY KEY,
          buyer VARCHAR(150) NOT NULL,
          division VARCHAR(100),
          season VARCHAR(80),
          style_number VARCHAR(120),
          product VARCHAR(100),
          po_number VARCHAR(120) NOT NULL,
          description TEXT,
          wash_type VARCHAR(100),
          order_qty INTEGER NOT NULL DEFAULT 0,
          x_fty_date VARCHAR(50),
          pp_sample_status VARCHAR(50) DEFAULT 'PENDING',
          fabric_status VARCHAR(50) DEFAULT 'IN_PROGRESS',
          trims_status VARCHAR(50) DEFAULT 'IN_PROGRESS',
          notes TEXT,
          remarks TEXT,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
      `);
      await query(`
        ALTER TABLE pre_production_orders
          ADD COLUMN IF NOT EXISTS style_number VARCHAR(120),
          ADD COLUMN IF NOT EXISTS remarks TEXT;
      `).catch(() => {});
    } else {
      await query(`
        CREATE TABLE IF NOT EXISTS \`pre_production_orders\` (
          \`id\` VARCHAR(60) NOT NULL PRIMARY KEY,
          \`buyer\` VARCHAR(150) NOT NULL,
          \`division\` VARCHAR(100) NULL,
          \`season\` VARCHAR(80) NULL,
          \`style_number\` VARCHAR(120) NULL,
          \`product\` VARCHAR(100) NULL,
          \`po_number\` VARCHAR(120) NOT NULL,
          \`description\` TEXT NULL,
          \`wash_type\` VARCHAR(100) NULL,
          \`order_qty\` INT NOT NULL DEFAULT 0,
          \`x_fty_date\` VARCHAR(50) NULL,
          \`pp_sample_status\` VARCHAR(50) DEFAULT 'PENDING',
          \`fabric_status\` VARCHAR(50) DEFAULT 'IN_PROGRESS',
          \`trims_status\` VARCHAR(50) DEFAULT 'IN_PROGRESS',
          \`notes\` TEXT NULL,
          \`remarks\` TEXT NULL,
          \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_buyer (\`buyer\`),
          INDEX idx_style (\`style_number\`),
          INDEX idx_po (\`po_number\`),
          INDEX idx_x_fty (\`x_fty_date\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      const cols = await query(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
          AND TABLE_NAME = 'pre_production_orders' 
          AND COLUMN_NAME IN ('style_number', 'remarks')
      `);
      const existingColNames = cols.map(c => c.COLUMN_NAME);
      if (!existingColNames.includes('style_number')) {
        await query(`ALTER TABLE \`pre_production_orders\` ADD COLUMN \`style_number\` VARCHAR(120) NULL AFTER \`season\``).catch(() => {});
      }
      if (!existingColNames.includes('remarks')) {
        await query(`ALTER TABLE \`pre_production_orders\` ADD COLUMN \`remarks\` TEXT NULL AFTER \`notes\``).catch(() => {});
      }
    }

    tableChecked = true;
  } catch (err) {
    console.warn('[Table Check Error - pre_production_orders]', err.message);
  }
}

// GET /api/pre-production
router.get('/', async (req, res) => {
  try {
    await ensureTableExists();
    const rows = await query(`
      SELECT * FROM pre_production_orders 
      ORDER BY 
        CASE 
          WHEN x_fty_date IS NULL OR x_fty_date = '' THEN 1 
          ELSE 0 
        END ASC,
        x_fty_date ASC, 
        created_at DESC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/pre-production/bulk (Upload Excel parsed rows dengan Smart Upsert & Lock Key: Style, Qty, X-Fty)
router.post('/bulk', async (req, res) => {
  try {
    await ensureTableExists();
    const { items, replaceExisting = false } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Daftar data upload kosong' });
    }

    if (replaceExisting) {
      await query('TRUNCATE TABLE pre_production_orders').catch(() => {
        return query('DELETE FROM pre_production_orders');
      });
    }

    // Helper untuk membuat kunci composite lock (Style Number + Order Qty + X-Fty Date)
    function generateLockKey(style, qty, xFty) {
      const s = String(style || '').trim().toLowerCase();
      const q = Math.max(0, parseInt(qty, 10) || 0);
      const x = String(xFty || '').trim().slice(0, 10);
      return `${s}___${q}___${x}`;
    }

    // Ambil data existing dari database untuk dicocokkan berdasarkan lock key
    const existingRows = await query(`
      SELECT id, buyer, division, season, style_number, product, po_number, 
             description, wash_type, order_qty, x_fty_date, 
             pp_sample_status, notes, remarks 
      FROM pre_production_orders
    `);

    const existingMap = new Map();
    for (const row of existingRows) {
      const key = generateLockKey(row.style_number, row.order_qty, row.x_fty_date);
      if (!existingMap.has(key)) {
        existingMap.set(key, row);
      }
    }

    let insertedCount = 0;
    let updatedCount = 0;

    for (const item of items) {
      const buyer = String(item.buyer || 'Unknown Buyer').trim().slice(0, 150);
      const poNumber = String(item.po_number || item.po || '').trim().slice(0, 120);
      const division = item.division ? String(item.division).trim().slice(0, 100) : null;
      const season = item.season ? String(item.season).trim().slice(0, 80) : null;
      const styleNumber = item.style_number || item.style || item.style_no || item.styleno 
        ? String(item.style_number || item.style || item.style_no || item.styleno).trim().slice(0, 120) 
        : null;
      const product = item.product ? String(item.product).trim().slice(0, 100) : null;
      const description = item.description || item.descriptions ? String(item.description || item.descriptions).trim() : null;
      const washType = item.wash_type || item.washType ? String(item.wash_type || item.washType).trim().slice(0, 100) : null;
      const orderQty = Math.max(0, parseInt(item.order_qty ?? item.qty ?? 0, 10) || 0);
      const xFtyDate = item.x_fty_date || item.x_fty || item.shipment_date ? String(item.x_fty_date || item.x_fty || item.shipment_date).trim().slice(0, 50) : null;
      const ppStatus = item.pp_sample_status || 'PENDING';
      const notes = item.notes ? String(item.notes).trim() : null;
      const remarks = item.remarks ? String(item.remarks).trim() : null;

      const lockKey = generateLockKey(styleNumber, orderQty, xFtyDate);

      if (existingMap.has(lockKey)) {
        // DATA SUDAH ADA -> LAKUKAN UPDATE DATA TERBARU
        const existing = existingMap.get(lockKey);
        const nextRemarks = remarks ?? existing.remarks;
        const nextNotes = notes ?? existing.notes;
        const nextPpStatus = (ppStatus && ppStatus !== 'PENDING') ? ppStatus : existing.pp_sample_status;

        const updateSql = `
          UPDATE pre_production_orders SET
            buyer = ?,
            division = ?,
            season = ?,
            product = ?,
            po_number = ?,
            description = ?,
            wash_type = ?,
            remarks = ?,
            notes = ?,
            pp_sample_status = ?,
            updated_at = NOW()
          WHERE id = ?
        `;

        await query(updateSql, [
          buyer,
          division,
          season,
          product,
          poNumber,
          description,
          washType,
          nextRemarks,
          nextNotes,
          nextPpStatus,
          existing.id
        ]);

        updatedCount++;
        // Update di map agar tetap sinkron
        existingMap.set(lockKey, {
          ...existing,
          buyer, division, season, product, po_number: poNumber, description, wash_type: washType,
          remarks: nextRemarks,
          notes: nextNotes,
          pp_sample_status: nextPpStatus
        });
      } else {
        // DATA BELUM ADA -> LAKUKAN INSERT DATA BARU
        const newId = String(item.id || `PP-${(styleNumber || 'ORD').replace(/[^a-zA-Z0-9]/g, '')}-${orderQty}-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 1000)}`).slice(0, 60);

        const insertSql = `
          INSERT INTO pre_production_orders (
            id, buyer, division, season, style_number, product, po_number, 
            description, wash_type, order_qty, x_fty_date, 
            pp_sample_status, notes, remarks
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        await query(insertSql, [
          newId, buyer, division, season, styleNumber, product, poNumber,
          description, washType, orderQty, xFtyDate,
          ppStatus, notes, remarks
        ]);

        insertedCount++;
        existingMap.set(lockKey, {
          id: newId,
          buyer, division, season, style_number: styleNumber, product, po_number: poNumber,
          description, wash_type: washType, order_qty: orderQty, x_fty_date: xFtyDate,
          pp_sample_status: ppStatus, notes, remarks
        });
      }
    }

    const all = await query(`
      SELECT * FROM pre_production_orders 
      ORDER BY 
        CASE 
          WHEN x_fty_date IS NULL OR x_fty_date = '' THEN 1 
          ELSE 0 
        END ASC,
        x_fty_date ASC, 
        created_at DESC
    `);

    res.json({
      success: true,
      message: `Sinkronisasi Excel berhasil: ${insertedCount} data baru disimpan, ${updatedCount} data lama diperbarui (Lock: Style, Qty Order, X-Fty).`,
      insertedCount,
      updatedCount,
      total: all.length,
      data: all
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/pre-production (Single create)
router.post('/', async (req, res) => {
  try {
    await ensureTableExists();
    const data = req.body;
    if (!data.buyer || !data.buyer.trim()) {
      return res.status(400).json({ success: false, error: 'Buyer wajib diisi' });
    }
    if (!data.po_number || !data.po_number.trim()) {
      return res.status(400).json({ success: false, error: 'PO Number wajib diisi' });
    }

    const id = (data.id && String(data.id).trim()) || `PP-${Date.now().toString().slice(-6)}`;
    const buyer = String(data.buyer).trim().slice(0, 150);
    const poNumber = String(data.po_number).trim().slice(0, 120);
    const division = data.division ? String(data.division).trim().slice(0, 100) : null;
    const season = data.season ? String(data.season).trim().slice(0, 80) : null;
    const styleNumber = data.style_number ? String(data.style_number).trim().slice(0, 120) : null;
    const product = data.product ? String(data.product).trim().slice(0, 100) : null;
    const description = data.description || data.descriptions ? String(data.description || data.descriptions).trim() : null;
    const washType = data.wash_type ? String(data.wash_type).trim().slice(0, 100) : null;
    const orderQty = Math.max(0, parseInt(data.order_qty, 10) || 0);
    const xFtyDate = data.x_fty_date ? String(data.x_fty_date).trim().slice(0, 50) : null;
    const ppStatus = data.pp_sample_status || 'PENDING';
    const notes = data.notes ? String(data.notes).trim() : null;
    const remarks = data.remarks ? String(data.remarks).trim() : (notes || null);

    const sql = `
      INSERT INTO pre_production_orders (
        id, buyer, division, season, style_number, product, po_number, 
        description, wash_type, order_qty, x_fty_date, 
        pp_sample_status, notes, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    await query(sql, [
      id, buyer, division, season, styleNumber, product, poNumber,
      description, washType, orderQty, xFtyDate,
      ppStatus, notes, remarks
    ]);

    const [created] = await query('SELECT * FROM pre_production_orders WHERE id = ?', [id]);
    res.status(201).json({ success: true, message: 'Data Pre-production berhasil ditambahkan', data: created });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/pre-production/:id (Single update)
router.put('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    const data = req.body;

    const [existing] = await query('SELECT * FROM pre_production_orders WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Data Pre-production tidak ditemukan' });
    }

    const updated = {
      buyer: data.buyer !== undefined ? String(data.buyer).trim().slice(0, 150) : existing.buyer,
      division: data.division !== undefined ? (data.division ? String(data.division).trim().slice(0, 100) : null) : existing.division,
      season: data.season !== undefined ? (data.season ? String(data.season).trim().slice(0, 80) : null) : existing.season,
      style_number: data.style_number !== undefined ? (data.style_number ? String(data.style_number).trim().slice(0, 120) : null) : existing.style_number,
      product: data.product !== undefined ? (data.product ? String(data.product).trim().slice(0, 100) : null) : existing.product,
      po_number: data.po_number !== undefined ? String(data.po_number).trim().slice(0, 120) : existing.po_number,
      description: data.description !== undefined ? (data.description ? String(data.description).trim() : null) : existing.description,
      wash_type: data.wash_type !== undefined ? (data.wash_type ? String(data.wash_type).trim().slice(0, 100) : null) : existing.wash_type,
      order_qty: data.order_qty !== undefined ? Math.max(0, parseInt(data.order_qty, 10) || 0) : existing.order_qty,
      x_fty_date: data.x_fty_date !== undefined ? (data.x_fty_date ? String(data.x_fty_date).trim().slice(0, 50) : null) : existing.x_fty_date,
      pp_sample_status: data.pp_sample_status !== undefined ? data.pp_sample_status : existing.pp_sample_status,
      fabric_status: data.fabric_status !== undefined ? data.fabric_status : existing.fabric_status,
      trims_status: data.trims_status !== undefined ? data.trims_status : existing.trims_status,
      notes: data.notes !== undefined ? (data.notes ? String(data.notes).trim() : null) : existing.notes,
      remarks: data.remarks !== undefined ? (data.remarks ? String(data.remarks).trim() : null) : existing.remarks
    };

    const sql = `
      UPDATE pre_production_orders SET
        buyer = ?, division = ?, season = ?, style_number = ?, product = ?, po_number = ?,
        description = ?, wash_type = ?, order_qty = ?, x_fty_date = ?,
        pp_sample_status = ?, fabric_status = ?, trims_status = ?, notes = ?, remarks = ?,
        updated_at = NOW()
      WHERE id = ?
    `;

    await query(sql, [
      updated.buyer, updated.division, updated.season, updated.style_number, updated.product, updated.po_number,
      updated.description, updated.wash_type, updated.order_qty, updated.x_fty_date,
      updated.pp_sample_status, updated.fabric_status, updated.trims_status, updated.notes, updated.remarks,
      id
    ]);

    const [row] = await query('SELECT * FROM pre_production_orders WHERE id = ?', [id]);
    res.json({ success: true, message: 'Data Pre-production berhasil diperbarui', data: row });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/pre-production/:id
router.delete('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    await query('DELETE FROM pre_production_orders WHERE id = ?', [id]);
    res.json({ success: true, message: 'Data Pre-production berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/pre-production (Clear all)
router.delete('/', async (req, res) => {
  try {
    await ensureTableExists();
    await query('DELETE FROM pre_production_orders');
    res.json({ success: true, message: 'Seluruh data Pre-production berhasil direset' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
