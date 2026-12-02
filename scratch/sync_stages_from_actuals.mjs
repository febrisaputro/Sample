import mysql from 'mysql2/promise';

async function main() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'sample_room_db'
  });

  // Check before
  const [before] = await conn.query('SELECT status_sample, count(*) as count FROM sample_orders GROUP BY status_sample');
  console.log('--- BEFORE STATUS DISTRIBUTION ---');
  console.log(before);

  // Update status_sample to match actual progress
  const [result] = await conn.query(`
    UPDATE sample_orders o
    JOIN sample_order_details d ON o.sample_id = d.sample_id
    SET o.status_sample = CASE
      WHEN o.status_sample IN ('ON_HOLD', 'CANCELLED') THEN o.status_sample
      WHEN d.actual_submit IS NOT NULL THEN 'COMPLETED'
      WHEN d.actual_qc_completed IS NOT NULL THEN 'QC'
      WHEN d.date_washing_received IS NOT NULL OR d.date_washing_send IS NOT NULL THEN 'WASHING'
      WHEN d.actual_sewing_start IS NOT NULL OR d.actual_sewing_finish IS NOT NULL THEN 'SEWING'
      WHEN d.date_embro_print_received IS NOT NULL OR d.date_embro_print_send IS NOT NULL THEN 'PRINT_EMBRO'
      WHEN d.date_actual_cutting IS NOT NULL THEN 'CUTTING'
      ELSE 'DRAFT'
    END,
    o.updated_at = NOW()
    WHERE o.status_sample NOT IN ('ON_HOLD', 'CANCELLED')
  `);

  console.log('Updated rows:', result.affectedRows);

  const [after] = await conn.query('SELECT status_sample, count(*) as count FROM sample_orders GROUP BY status_sample');
  console.log('\n--- AFTER STATUS DISTRIBUTION ---');
  console.log(after);

  await conn.end();
}

main().catch(console.error);

