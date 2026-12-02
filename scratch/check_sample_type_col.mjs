import { query, pool } from '../server/db.js';

async function main() {
  const rows = await query(`
    SELECT o.sample_id, o.sample_type, o.status_sample, 
           d.date_actual_cutting, d.actual_sewing_start, d.actual_sewing_finish, d.actual_qc_completed, d.actual_submit
    FROM sample_orders o
    LEFT JOIN sample_order_details d ON o.sample_id = d.sample_id
    LIMIT 20
  `);
  console.log('Sample data sample_type vs status_sample:');
  console.table(rows);

  const [distinctTypes] = await query(`SELECT DISTINCT sample_type, COUNT(*) as c FROM sample_orders GROUP BY sample_type`);
  console.log('Distinct sample_type:');
  console.table(distinctTypes);

  if (pool) await pool.end();
}

main().catch(console.error);
