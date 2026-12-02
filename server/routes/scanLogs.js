import express from 'express';
import { query } from '../db.js';

const router = express.Router();

// GET /api/scan-logs
router.get('/', async (req, res) => {
  try {
    const { sample_id, stage, limit = 50 } = req.query;
    let sql = 'SELECT * FROM scan_logs WHERE 1=1';
    const params = [];

    if (sample_id) {
      sql += ' AND sample_id = ?';
      params.push(sample_id);
    }
    if (stage) {
      sql += ' AND stage = ?';
      params.push(stage);
    }

    sql += ' ORDER BY scanned_at DESC LIMIT ?';
    params.push(Number(limit));

    const rows = await query(sql, params);
    const formatted = rows.map(r => ({
      ...r,
      operator_ids: typeof r.operator_ids === 'string' ? JSON.parse(r.operator_ids) : (r.operator_ids || [])
    }));

    res.json({ success: true, data: formatted });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
