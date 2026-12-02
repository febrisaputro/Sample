import { query } from '../server/db.js';

async function main() {
  try {
    const rows = await query(`
      SELECT 
        o.sample_id, 
        d.date_actual_cutting, 
        d.actual_sewing_start, 
        d.actual_sewing_finish, 
        d.date_washing_send, 
        d.actual_qc_date,
        d.actual_qc_completed
      FROM sample_orders o
      JOIN sample_order_details d ON o.sample_id = d.sample_id
      WHERE d.actual_sewing_finish IS NOT NULL AND d.date_washing_send IS NULL
      LIMIT 10
    `);
    console.table(rows);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

