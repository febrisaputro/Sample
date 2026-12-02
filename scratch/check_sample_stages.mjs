import { query, pool } from '../server/db.js';

async function main() {
  const [cols] = await query(`DESCRIBE sample_orders`);
  console.log('Columns of sample_orders:');
  console.table(cols);

  const [stages] = await query(`SELECT DISTINCT status_sample, COUNT(*) as count FROM sample_orders GROUP BY status_sample`);
  console.log('Distinct status_sample in sample_orders:');
  console.table(stages);

  const [dateCounts] = await query(`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN d.date_actual_cutting IS NOT NULL THEN 1 ELSE 0 END) as has_cutting_date,
      SUM(CASE WHEN d.actual_sewing_start IS NOT NULL THEN 1 ELSE 0 END) as has_sewing_start,
      SUM(CASE WHEN d.actual_sewing_finish IS NOT NULL THEN 1 ELSE 0 END) as has_sewing_finish,
      SUM(CASE WHEN d.actual_qc_completed IS NOT NULL THEN 1 ELSE 0 END) as has_qc,
      SUM(CASE WHEN d.actual_complete IS NOT NULL THEN 1 ELSE 0 END) as has_complete,
      SUM(CASE WHEN d.actual_submit IS NOT NULL THEN 1 ELSE 0 END) as has_submit
    FROM sample_orders o
    LEFT JOIN sample_order_details d ON o.sample_id = d.sample_id
  `);
  console.log('Actual dates counts in database:');
  console.table(dateCounts);

  if (pool) await pool.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

