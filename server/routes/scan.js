import express from 'express';
import { query } from '../db.js';

const router = express.Router();

const STAGES_SEQUENCE = ['DRAFT', 'CUTTING', 'PRINT_EMBRO', 'SEWING', 'WASHING', 'QC', 'COMPLETED'];

// POST /api/scan
router.post('/', async (req, res) => {
  try {
    const { barcode, targetStage, operatorId, notes } = req.body;

    if (!barcode) {
      return res.status(400).json({ success: false, error: 'Barcode / Sample ID is required' });
    }

    const cleanBarcode = String(barcode).trim().slice(0, 50);
    if (!cleanBarcode) {
      return res.status(400).json({ success: false, error: 'Barcode tidak boleh kosong' });
    }

    if (targetStage && !STAGES_SEQUENCE.includes(targetStage)) {
      return res.status(400).json({ success: false, error: `Target stage "${targetStage}" tidak valid` });
    }

    // 1. Locate sample order with details
    const rows = await query(`
      SELECT o.*, d.date_fabric_received, d.date_actual_cutting,
             d.date_embro_print_send, d.actual_sewing_start, d.date_washing_send,
             d.actual_sewing_finish, d.actual_qc_completed, d.operator_count
      FROM sample_orders o
      LEFT JOIN sample_order_details d ON o.sample_id = d.sample_id
      WHERE o.sample_id = ?
    `, [cleanBarcode]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: `Sample dengan barcode "${cleanBarcode}" tidak ditemukan di sistem.` });
    }

    const sample = rows[0];
    const currentStatus = sample.status_sample || sample.status || 'DRAFT';

    // 2. Determine target stage
    let nextStage = targetStage;
    if (!nextStage) {
      const currentIndex = STAGES_SEQUENCE.indexOf(currentStatus);
      if (currentIndex === -1 || currentIndex >= STAGES_SEQUENCE.length - 1) {
        nextStage = 'COMPLETED';
      } else {
        nextStage = STAGES_SEQUENCE[currentIndex + 1];
      }
    }

    // 3. Validation: If advancing to CUTTING, check material readiness
    if (nextStage === 'CUTTING') {
      const hasFabric = Boolean(sample.date_fabric_received);
      if (!hasFabric) {
        return res.status(400).json({
          success: false,
          error: `Gagal Scan: Kain (Fabric) untuk sample ${sample.sample_id} belum diterima di SRMS. Pastikan gerbang material 100% lengkap.`
        });
      }
    }

    // 4. Update stage on sample_orders
    await query('UPDATE sample_orders SET status_sample = ?, updated_at = NOW() WHERE sample_id = ?', [nextStage, sample.sample_id]);

    // 5. Update timestamp mapping on sample_order_details
    const timestampMap = {
      CUTTING: 'date_actual_cutting',
      PRINT_EMBRO: 'date_embro_print_send',
      SEWING: 'actual_sewing_start',
      WASHING: 'date_washing_send',
      QC: 'actual_sewing_finish',
      COMPLETED: 'actual_qc_completed'
    };

    let detailSql = 'UPDATE sample_order_details SET updated_at = NOW()';
    const detailParams = [];

    if (timestampMap[nextStage]) {
      detailSql += `, ${timestampMap[nextStage]} = COALESCE(${timestampMap[nextStage]}, NOW())`;
    }
    if (nextStage === 'COMPLETED') {
      detailSql += ', actual_complete = COALESCE(actual_complete, CURRENT_DATE)';
    }

    const operatorIds = operatorId ? [operatorId] : [];
    if (operatorId) {
      detailSql += ', operator_count = COALESCE(operator_count, 0) + 1';
      // Mark operator as working
      await query('UPDATE operators SET is_available = FALSE, current_active_task = ? WHERE operator_id = ? OR id = ?', [
        sample.sample_id,
        operatorId,
        operatorId
      ]).catch(() => {});
    }

    detailSql += ' WHERE sample_id = ?';
    detailParams.push(sample.sample_id);

    await query(detailSql, detailParams);

    // 5. Insert scan log
    const scanId = `SCN-${Date.now().toString().slice(-6)}`;
    await query(
      'INSERT INTO scan_logs (scan_id, sample_id, stage, operator_ids, notes) VALUES (?, ?, ?, ?, ?)',
      [
        scanId,
        sample.sample_id,
        nextStage,
        JSON.stringify(operatorIds),
        notes || `Scanned into stage ${nextStage}`
      ]
    );

    res.json({
      success: true,
      message: `Barcode ${cleanBarcode} berhasil diproses. Stage maju ke ${nextStage}`,
      data: {
        sample_id: sample.sample_id,
        style: sample.style,
        previous_stage: currentStatus,
        current_stage: nextStage,
        scan_id: scanId
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
