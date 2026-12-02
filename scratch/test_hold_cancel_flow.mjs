import { query } from '../server/db.js';

async function main() {
  try {
    console.log('Testing Hold, Resume, and Cancel flow on test sample...');

    // Pick a test sample
    const [testSample] = await query('SELECT sample_id, status_sample FROM sample_orders LIMIT 1');
    if (!testSample) {
      console.log('No samples to test.');
      process.exit(0);
    }

    const testId = testSample.sample_id;
    const initialStage = testSample.status_sample;
    console.log(`Using sample: ${testId} (Initial stage: ${initialStage})`);

    // 1. TEST HOLD
    console.log('\n--- 1. Testing HOLD ---');
    const holdReason = 'Testing: Buyer meminta hold revisi waistband';
    await query('UPDATE sample_orders SET status_sample = ? WHERE sample_id = ?', ['ON_HOLD', testId]);
    await query(`
      UPDATE sample_order_details 
      SET previous_stage = ?, hold_reason = ?, hold_date = NOW() 
      WHERE sample_id = ?
    `, [initialStage, holdReason, testId]);
    await query(`
      INSERT INTO scan_logs (scan_id, sample_id, stage, operator_ids, notes, scanned_at)
      VALUES (?, ?, ?, ?, ?, NOW())
    `, [`SCN-TEST-HLD`, testId, 'ON_HOLD', '[]', `[HOLD BUYER] ${holdReason}`]);

    const [afterHold] = await query(`
      SELECT o.status_sample, d.previous_stage, d.hold_reason, d.hold_date
      FROM sample_orders o
      JOIN sample_order_details d ON o.sample_id = d.sample_id
      WHERE o.sample_id = ?
    `, [testId]);
    console.log('After HOLD:', afterHold);

    // 2. TEST RESUME
    console.log('\n--- 2. Testing RESUME ---');
    const resumeNotes = 'Approval diterima, lanjutkan proses';
    const restoreStage = afterHold.previous_stage || 'DRAFT';
    await query('UPDATE sample_orders SET status_sample = ? WHERE sample_id = ?', [restoreStage, testId]);
    await query(`
      UPDATE sample_order_details 
      SET hold_reason = NULL, hold_date = NULL 
      WHERE sample_id = ?
    `, [testId]);
    await query(`
      INSERT INTO scan_logs (scan_id, sample_id, stage, operator_ids, notes, scanned_at)
      VALUES (?, ?, ?, ?, ?, NOW())
    `, [`SCN-TEST-RSM`, testId, restoreStage, '[]', `[RESUME / UNHOLD] ${resumeNotes}`]);

    const [afterResume] = await query(`
      SELECT o.status_sample, d.previous_stage, d.hold_reason, d.hold_date
      FROM sample_orders o
      JOIN sample_order_details d ON o.sample_id = d.sample_id
      WHERE o.sample_id = ?
    `, [testId]);
    console.log('After RESUME:', afterResume);

    // 3. TEST CANCEL
    console.log('\n--- 3. Testing CANCEL ---');
    const cancelReason = 'Testing: Buyer membatalkan order style ini';
    await query('UPDATE sample_orders SET status_sample = ? WHERE sample_id = ?', ['CANCELLED', testId]);
    await query(`
      UPDATE sample_order_details 
      SET previous_stage = ?, cancel_reason = ?, cancel_date = NOW() 
      WHERE sample_id = ?
    `, [restoreStage, cancelReason, testId]);
    await query(`
      INSERT INTO scan_logs (scan_id, sample_id, stage, operator_ids, notes, scanned_at)
      VALUES (?, ?, ?, ?, ?, NOW())
    `, [`SCN-TEST-CNC`, testId, 'CANCELLED', '[]', `[CANCEL BUYER] ${cancelReason}`]);

    const [afterCancel] = await query(`
      SELECT o.status_sample, d.previous_stage, d.cancel_reason, d.cancel_date
      FROM sample_orders o
      JOIN sample_order_details d ON o.sample_id = d.sample_id
      WHERE o.sample_id = ?
    `, [testId]);
    console.log('After CANCEL:', afterCancel);

    // Verify logs
    const testLogs = await query(`SELECT scan_id, sample_id, stage, notes FROM scan_logs WHERE scan_id LIKE 'SCN-TEST%'`);
    console.log('\nVerified Audit Scan Logs for test:');
    console.table(testLogs);

    // Clean up test state (restore sample back to initialStage and remove test logs)
    await query('UPDATE sample_orders SET status_sample = ? WHERE sample_id = ?', [initialStage, testId]);
    await query('UPDATE sample_order_details SET cancel_reason = NULL, cancel_date = NULL, previous_stage = NULL WHERE sample_id = ?', [testId]);
    await query(`DELETE FROM scan_logs WHERE scan_id LIKE 'SCN-TEST%'`);
    console.log('\nTest cleanup complete! Sample restored to initial state.');

    process.exit(0);
  } catch (err) {
    console.error('Test error:', err);
    process.exit(1);
  }
}

main();

