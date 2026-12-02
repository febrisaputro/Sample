import { query } from '../server/db.js';

async function main() {
  try {
    const washingSamples = await query(`
      SELECT 
        o.sample_id, 
        o.sample_type, 
        d.date_actual_cutting, 
        d.actual_sewing_start, 
        d.actual_sewing_finish, 
        d.date_washing_send, 
        d.date_washing_received, 
        d.actual_qc_completed, 
        d.actual_submit
      FROM sample_orders o
      JOIN sample_order_details d ON o.sample_id = d.sample_id
      WHERE d.date_washing_send IS NOT NULL OR d.date_washing_received IS NOT NULL
      LIMIT 10
    `);
    console.table(washingSamples);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

