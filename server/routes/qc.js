import express from 'express';
import { query, isPostgres, boolParam } from '../db.js';
import { validateUploadPayload } from '../middleware/security.js';

const router = express.Router();

const VALID_QC_RESULTS = ['PASS', 'PASS_WITH_MINOR_TOUCHUP', 'REWORK', 'REJECT'];
const VALID_SEVERITIES = ['CRITICAL', 'MAJOR', 'MINOR'];

let qcColumnsChecked = false;
async function ensureColumnsExist() {
  if (qcColumnsChecked) return;
  try {
    if (isPostgres) {
      await query(`
        ALTER TABLE qc_inspections
          ADD COLUMN IF NOT EXISTS actual_measurement_file_url TEXT,
          ADD COLUMN IF NOT EXISTS actual_measurement_file_name VARCHAR(255),
          ADD COLUMN IF NOT EXISTS actual_measurement_file_type VARCHAR(50),
          ADD COLUMN IF NOT EXISTS actual_measurement_notes TEXT;
      `);
    } else {
      const cols = await query(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
          AND TABLE_NAME = 'qc_inspections' 
          AND COLUMN_NAME = 'actual_measurement_file_url'
      `);
      if (cols.length === 0) {
        await query(`
          ALTER TABLE \`qc_inspections\` 
          ADD COLUMN \`actual_measurement_file_url\` LONGTEXT NULL,
          ADD COLUMN \`actual_measurement_file_name\` VARCHAR(255) NULL,
          ADD COLUMN \`actual_measurement_file_type\` VARCHAR(50) NULL,
          ADD COLUMN \`actual_measurement_notes\` TEXT NULL
        `);
      }
    }
    qcColumnsChecked = true;
  } catch (err) {
    console.error('[QC] Warning check columns:', err.message);
  }
}

// GET /api/qc/inspections
router.get('/inspections', async (req, res) => {
  try {
    await ensureColumnsExist();
    const inspections = await query('SELECT * FROM qc_inspections ORDER BY inspected_at DESC');
    
    // Attach defects and measurements for each inspection
    const enriched = await Promise.all(inspections.map(async (insp) => {
      const defects = await query('SELECT * FROM qc_defects WHERE inspection_id = ?', [insp.inspection_id]);
      const measurements = await query('SELECT * FROM qc_measurement_issues WHERE inspection_id = ?', [insp.inspection_id]);
      return {
        ...insp,
        defects,
        measurement_issues: measurements
      };
    }));

    res.json({ success: true, data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/qc/inspections
router.post('/inspections', async (req, res) => {
  try {
    await ensureColumnsExist();
    const { 
      inspection_id, 
      sample_id, 
      inspector_name, 
      result, 
      notes,
      actual_measurement_file_url = null,
      actual_measurement_file_name = null,
      actual_measurement_file_type = null,
      actual_measurement_notes = null,
      defects = [], 
      measurements = [] 
    } = req.body;

    // Validasi Keamanan Berkas Upload
    if (actual_measurement_file_url) {
      const fileCheck = validateUploadPayload(actual_measurement_file_url);
      if (!fileCheck.valid) {
        return res.status(400).json({ success: false, error: fileCheck.error });
      }
    }

    // Validasi Result QC
    const cleanResult = VALID_QC_RESULTS.includes(result) ? result : 'PASS';
    const cleanInspector = (inspector_name || 'Inspector QC').slice(0, 100);
    const cleanNotes = notes ? String(notes).slice(0, 2000) : null;
    const cleanMeasureNotes = actual_measurement_notes ? String(actual_measurement_notes).slice(0, 1000) : null;
    const cleanFileName = actual_measurement_file_name ? String(actual_measurement_file_name).slice(0, 255).replace(/[^\w\s.\-_]/gi, '') : null;

    const id = inspection_id || `QC-${Date.now().toString().slice(-6)}`;

    // 1. Insert Inspection
    await query(
      `INSERT INTO qc_inspections 
        (inspection_id, sample_id, inspector_name, result, notes, actual_measurement_file_url, actual_measurement_file_name, actual_measurement_file_type, actual_measurement_notes) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, 
        sample_id, 
        cleanInspector, 
        cleanResult, 
        cleanNotes,
        actual_measurement_file_url,
        cleanFileName,
        actual_measurement_file_type ? String(actual_measurement_file_type).slice(0, 50) : null,
        cleanMeasureNotes
      ]
    );

    // 2. Insert Defects
    for (const defect of defects) {
      const defectId = defect.defect_id || `DEF-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 100)}`;
      await query(
        `INSERT INTO qc_defects (defect_id, inspection_id, area, defect_type, severity, photo_url, responsible_operator_id, responsible_operator_name, remarks)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          defectId,
          id,
          defect.area || 'General',
          defect.defect_type || 'Unknown',
          defect.severity || 'MINOR',
          defect.photo_url || null,
          defect.responsible_operator_id || null,
          defect.responsible_operator_name || null,
          defect.remarks || null
        ]
      );
    }

    // 3. Insert Measurements (if any provided from legacy)
    for (const m of measurements) {
      const issueId = m.issue_id || `MEAS-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 100)}`;
      const dev = Number((m.actual - m.standard).toFixed(2));
      const outOfSpec = dev > (m.tolPlus || 0.5) || dev < (m.tolMinus || -0.5);

      await query(
        `INSERT INTO qc_measurement_issues (issue_id, inspection_id, point_of_measure, standard_spec, actual_spec, tolerance_plus, tolerance_minus, deviation, is_out_of_spec)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          issueId,
          id,
          m.pom || m.point_of_measure,
          m.standard || m.standard_spec,
          m.actual || m.actual_spec,
          m.tolPlus || m.tolerance_plus || 0.5,
          m.tolMinus || m.tolerance_minus || -0.5,
          dev,
          boolParam(outOfSpec)
        ]
      );
    }

    // If result is PASS or PASS_WITH_MINOR_TOUCHUP, update sample actual_qc_completed
    if (result === 'PASS' || result === 'PASS_WITH_MINOR_TOUCHUP') {
      await query(
        'UPDATE sample_orders SET status_sample = ?, updated_at = NOW() WHERE sample_id = ?',
        ['COMPLETED', sample_id]
      );
      await query(
        'UPDATE sample_order_details SET actual_qc_completed = NOW(), actual_complete = CURRENT_DATE, updated_at = NOW() WHERE sample_id = ?',
        [sample_id]
      );

      await query(
        'INSERT INTO scan_logs (scan_id, sample_id, stage, notes) VALUES (?, ?, ?, ?)',
        [`SCN-${Date.now().toString().slice(-4)}`, sample_id, 'COMPLETED', `Lolos QC (${result}) disetujui oleh ${inspector_name}`]
      );
    }

    res.status(201).json({ success: true, message: 'QC Inspection recorded successfully', inspection_id: id });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
