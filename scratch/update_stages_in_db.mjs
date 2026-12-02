import { query } from '../server/db.js';

async function main() {
  try {
    console.log('Running SQL UPDATE to synchronize status_sample with actual production stages...');

    const updateRes = await query(`
      UPDATE sample_orders o
      JOIN sample_order_details d ON o.sample_id = d.sample_id
      SET o.status_sample = CASE
        WHEN d.actual_submit IS NOT NULL OR d.actual_complete IS NOT NULL THEN 'COMPLETED'
        WHEN d.actual_qc_completed IS NOT NULL THEN 'QC'
        WHEN d.date_washing_send IS NOT NULL OR d.date_washing_received IS NOT NULL THEN 'WASHING'
        WHEN d.actual_sewing_start IS NOT NULL OR d.actual_sewing_finish IS NOT NULL THEN 'SEWING'
        WHEN d.date_embro_print_send IS NOT NULL OR d.date_embro_print_received IS NOT NULL THEN 'PRINT_EMBRO'
        WHEN d.date_actual_cutting IS NOT NULL THEN 'CUTTING'
        ELSE 'DRAFT'
      END
    `);

    console.log('Update result:', updateRes);

    const counts = await query(`
      SELECT status_sample, COUNT(*) as cnt 
      FROM sample_orders 
      GROUP BY status_sample 
      ORDER BY FIELD(status_sample, 'DRAFT', 'CUTTING', 'PRINT_EMBRO', 'SEWING', 'WASHING', 'QC', 'COMPLETED')
    `);

    console.log('New status_sample counts in database:');
    console.table(counts);

    const sampleTypesCheck = await query(`
      SELECT sample_type, COUNT(*) as cnt 
      FROM sample_orders 
      GROUP BY sample_type
    `);
    console.log('sample_type counts (confirming preserved):');
    console.table(sampleTypesCheck);

    process.exit(0);
  } catch (err) {
    console.error('Error during update:', err);
    process.exit(1);
  }
}

main();

