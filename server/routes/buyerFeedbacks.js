import express from 'express';
import { query, isPostgres, boolParam } from '../db.js';

const router = express.Router();

let tableChecked = false;
async function ensureTableExists() {
  if (tableChecked) return;
  try {
    if (isPostgres) {
      await query(`
        CREATE TABLE IF NOT EXISTS buyer_feedbacks (
          feedback_id VARCHAR(50) PRIMARY KEY,
          sample_id VARCHAR(50) NOT NULL REFERENCES sample_orders(sample_id) ON DELETE CASCADE,
          feedback_date DATE DEFAULT CURRENT_DATE,
          reviewer_name VARCHAR(255) NOT NULL,
          decision VARCHAR(50) NOT NULL DEFAULT 'APPROVED',
          rejection_category VARCHAR(50),
          buyer_comments TEXT NOT NULL,
          specific_measurements_failed JSONB DEFAULT '[]'::jsonb,
          requires_resample BOOLEAN DEFAULT FALSE,
          next_suggested_sample_type VARCHAR(50),
          remarks TEXT,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
      `);
      await query('ALTER TABLE buyer_feedbacks ADD COLUMN IF NOT EXISTS remarks TEXT').catch(() => {});
    } else {
      await query(`
        CREATE TABLE IF NOT EXISTS \`buyer_feedbacks\` (
          \`feedback_id\` VARCHAR(50) NOT NULL PRIMARY KEY,
          \`sample_id\` VARCHAR(50) NOT NULL,
          \`feedback_date\` DATE DEFAULT (CURRENT_DATE),
          \`reviewer_name\` VARCHAR(255) NOT NULL,
          \`decision\` VARCHAR(50) NOT NULL DEFAULT 'APPROVED',
          \`rejection_category\` VARCHAR(50) NULL,
          \`buyer_comments\` TEXT NOT NULL,
          \`specific_measurements_failed\` JSON NULL,
          \`requires_resample\` BOOLEAN DEFAULT FALSE,
          \`next_suggested_sample_type\` VARCHAR(50) NULL,
          \`remarks\` TEXT NULL,
          \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX \`idx_feedback_sample\` (\`sample_id\`),
          CONSTRAINT \`fk_feedback_sample\` FOREIGN KEY (\`sample_id\`) REFERENCES \`sample_orders\` (\`sample_id\`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      const cols = await query(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
          AND TABLE_NAME = 'buyer_feedbacks' 
          AND COLUMN_NAME = 'remarks'
      `);
      if (cols.length === 0) {
        await query(`ALTER TABLE \`buyer_feedbacks\` ADD COLUMN \`remarks\` TEXT NULL AFTER \`buyer_comments\``).catch(() => {});
      }
    }

    tableChecked = true;
  } catch (err) {
    console.warn('[Table Check Error - buyer_feedbacks]', err.message);
  }
}

// Format baris feedback agar konsisten
function formatFeedbackRow(row) {
  if (!row) return null;
  const fDate = row.feedback_date ? (typeof row.feedback_date === 'string' ? row.feedback_date.split('T')[0] : new Date(row.feedback_date).toISOString().split('T')[0]) : '';
  return {
    ...row,
    id: row.feedback_id,
    feedback_id: row.feedback_id,
    feedback_date: fDate,
    comment_released_date: fDate,
    requires_resample: Boolean(row.requires_resample),
    specific_measurements_failed: typeof row.specific_measurements_failed === 'string'
      ? JSON.parse(row.specific_measurements_failed)
      : (row.specific_measurements_failed || [])
  };
}

// GET /api/buyer-feedbacks (Daftar semua feedback buyer di-join dengan sample_orders)
router.get('/', async (req, res) => {
  try {
    await ensureTableExists();
    const { sample_id, style, decision } = req.query;

    let sql = `
      SELECT 
        f.*,
        s.style,
        s.model,
        s.buyer as buyer_name,
        s.sample_type,
        s.received_sr_date as received_sr,
        s.status_sample as sample_status,
        s.product_item,
        d.actual_submit as actual_sample_submit,
        d.actual_complete as actual_bbr_submit
      FROM buyer_feedbacks f
      LEFT JOIN sample_orders s ON f.sample_id = s.sample_id
      LEFT JOIN sample_order_details d ON s.sample_id = d.sample_id
      WHERE 1=1
    `;
    const params = [];

    if (sample_id) {
      sql += ' AND f.sample_id = ?';
      params.push(sample_id);
    }
    if (style) {
      sql += ' AND s.style = ?';
      params.push(style);
    }
    if (decision) {
      sql += ' AND f.decision = ?';
      params.push(decision);
    }

    sql += ' ORDER BY f.feedback_date DESC, f.created_at DESC';

    const rows = await query(sql, params);
    res.json({ success: true, data: rows.map(formatFeedbackRow) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/buyer-feedbacks/:id
router.get('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    const rows = await query(`
      SELECT 
        f.*,
        s.style,
        s.model,
        s.buyer as buyer_name,
        s.sample_type,
        s.received_sr_date as received_sr,
        s.status_sample as sample_status,
        s.product_item
      FROM buyer_feedbacks f
      LEFT JOIN sample_orders s ON f.sample_id = s.sample_id
      WHERE f.feedback_id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Feedback tidak ditemukan' });
    }
    res.json({ success: true, data: formatFeedbackRow(rows[0]) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/buyer-feedbacks (Hanya bisa tulis feedback untuk sample order yang valid/terima)
router.post('/', async (req, res) => {
  try {
    await ensureTableExists();
    const data = req.body;

    if (!data.sample_id || !String(data.sample_id).trim()) {
      return res.status(400).json({ 
        success: false, 
        error: 'Sample Order wajib dipilih! Feedback harus terhubung dengan sample order.' 
      });
    }

    const cleanSampleId = String(data.sample_id).trim();

    // Validasi apakah sample order ada di database
    const sampleRows = await query(
      'SELECT sample_id, style, buyer as buyer_name, sample_type FROM sample_orders WHERE sample_id = ?',
      [cleanSampleId]
    );

    let actualSampleId = cleanSampleId;
    let sampleBuyerName = String(data.buyer_name || data.buyer || 'Buyer').trim();
    let sampleStyle = String(data.style || data.style_number || '').trim();

    if (sampleRows.length === 0) {
      const styleInput = sampleStyle;
      if (styleInput) {
        // Otomatis buat sample order di database agar terhubung langsung dengan style ini
        actualSampleId = cleanSampleId.startsWith('SMP-') || cleanSampleId.startsWith('SO-') 
          ? cleanSampleId 
          : `SO-${styleInput.replace(/[^a-zA-Z0-9]/g, '').slice(0, 15)}-${Date.now().toString().slice(-4)}`;
        await query(`
          INSERT INTO sample_orders (
            sample_id, buyer, style, model, size, color, sample_type, status_sample, received_sr_date
          ) VALUES (?, ?, ?, 'STD-01', 'M', 'STANDARD', ?, 'COMPLETED', CURRENT_DATE)
        `, [
          actualSampleId, 
          sampleBuyerName, 
          styleInput, 
          data.sample_type || '1ST_FIT'
        ]).catch((err) => {
          console.warn('[Auto-create sample_order warning]', err.message);
        });

        // Also insert detail
        await query(`
          INSERT INTO sample_order_details (
            sample_id, actual_complete
          ) VALUES (?, CURRENT_DATE)
        `, [actualSampleId]).catch(() => {});
      } else {
        return res.status(400).json({
          success: false,
          error: `Sample Order "${cleanSampleId}" tidak ditemukan di sistem. Hanya sample order yang terdaftar yang dapat dicatat feedback-nya.`
        });
      }
    } else {
      actualSampleId = sampleRows[0].sample_id;
      sampleBuyerName = sampleRows[0].buyer_name || sampleBuyerName;
      sampleStyle = sampleRows[0].style || sampleStyle;
    }

    const currentYear = new Date().getFullYear();
    const feedbackId = data.feedback_id || data.id || `FB-${currentYear}-${Date.now().toString().slice(-4)}`;
    const feedbackDate = data.feedback_date || data.comment_released_date || new Date().toISOString().split('T')[0];
    const reviewerName = String(data.reviewer_name || sampleBuyerName || 'Buyer Representative').trim().slice(0, 255);
    const decision = String(data.decision || 'APPROVED').trim().slice(0, 50);
    const rejectionCategory = data.rejection_category ? String(data.rejection_category).trim().slice(0, 50) : null;
    const buyerComments = String(data.buyer_comments || data.comments || '').trim();
    const requiresResample = boolParam(data.requires_resample);
    const nextSuggestedSample = data.next_suggested_sample_type ? String(data.next_suggested_sample_type).trim().slice(0, 50) : null;
    const remarks = data.remarks ? String(data.remarks).trim() : null;

    if (!buyerComments) {
      return res.status(400).json({ success: false, error: 'Komentar / Feedback Buyer wajib diisi.' });
    }

    const sql = `
      INSERT INTO buyer_feedbacks (
        feedback_id, sample_id, feedback_date, reviewer_name,
        decision, rejection_category, buyer_comments,
        requires_resample, next_suggested_sample_type, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    await query(sql, [
      feedbackId, actualSampleId, feedbackDate, reviewerName,
      decision, rejectionCategory, buyerComments,
      requiresResample, nextSuggestedSample, remarks
    ]);

    // Ambil data lengkap yang baru dibuat
    const [created] = await query(`
      SELECT 
        f.*,
        s.style,
        s.model,
        s.buyer as buyer_name,
        s.sample_type,
        s.received_sr_date as received_sr,
        s.status_sample as sample_status,
        s.product_item
      FROM buyer_feedbacks f
      LEFT JOIN sample_orders s ON f.sample_id = s.sample_id
      WHERE f.feedback_id = ?
    `, [feedbackId]);

    res.status(201).json({
      success: true,
      message: `Feedback Buyer untuk Sample ${actualSampleId}${sampleStyle ? ` (${sampleStyle})` : ''} berhasil disimpan.`,
      data: formatFeedbackRow(created)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/buyer-feedbacks/:id
router.put('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    const data = req.body;

    const [existing] = await query('SELECT * FROM buyer_feedbacks WHERE feedback_id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Data feedback tidak ditemukan' });
    }

    const feedbackDate = data.feedback_date || data.comment_released_date || existing.feedback_date;
    const reviewerName = data.reviewer_name !== undefined ? String(data.reviewer_name).trim().slice(0, 255) : existing.reviewer_name;
    const decision = data.decision !== undefined ? String(data.decision).trim().slice(0, 50) : existing.decision;
    const rejectionCategory = data.rejection_category !== undefined ? (data.rejection_category ? String(data.rejection_category).trim().slice(0, 50) : null) : existing.rejection_category;
    const buyerComments = data.buyer_comments !== undefined ? String(data.buyer_comments).trim() : existing.buyer_comments;
    const requiresResample = data.requires_resample !== undefined ? boolParam(data.requires_resample) : boolParam(existing.requires_resample);
    const nextSuggestedSample = data.next_suggested_sample_type !== undefined ? (data.next_suggested_sample_type ? String(data.next_suggested_sample_type).trim().slice(0, 50) : null) : existing.next_suggested_sample_type;
    const remarks = data.remarks !== undefined ? (data.remarks ? String(data.remarks).trim() : null) : existing.remarks;

    const sql = `
      UPDATE buyer_feedbacks SET
        feedback_date = ?,
        reviewer_name = ?,
        decision = ?,
        rejection_category = ?,
        buyer_comments = ?,
        requires_resample = ?,
        next_suggested_sample_type = ?,
        remarks = ?,
        updated_at = NOW()
      WHERE feedback_id = ?
    `;

    await query(sql, [
      feedbackDate, reviewerName, decision, rejectionCategory,
      buyerComments, requiresResample, nextSuggestedSample, remarks,
      id
    ]);

    const [updated] = await query(`
      SELECT 
        f.*,
        s.style,
        s.model,
        s.buyer as buyer_name,
        s.sample_type,
        s.received_sr_date as received_sr,
        s.status_sample as sample_status,
        s.product_item
      FROM buyer_feedbacks f
      LEFT JOIN sample_orders s ON f.sample_id = s.sample_id
      WHERE f.feedback_id = ?
    `, [id]);

    res.json({
      success: true,
      message: 'Feedback Buyer berhasil diperbarui',
      data: formatFeedbackRow(updated)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/buyer-feedbacks/:id
router.delete('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    await query('DELETE FROM buyer_feedbacks WHERE feedback_id = ?', [id]);
    res.json({ success: true, message: 'Feedback Buyer berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
