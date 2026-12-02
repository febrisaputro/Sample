import { query } from '../server/db.js';

async function main() {
  try {
    const qcRows = await query(`
      SELECT sample_id, actual_qc_date, actual_qc_completed, actual_submit, actual_complete 
      FROM sample_order_details 
      WHERE actual_qc_date IS NOT NULL 
         OR actual_qc_completed IS NOT NULL 
         OR actual_submit IS NOT NULL 
         OR actual_complete IS NOT NULL
    `);
    console.log('QC / Submit rows count:', qcRows.length);
    if (qcRows.length > 0) console.table(qcRows);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

