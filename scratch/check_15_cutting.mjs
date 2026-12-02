import { query, pool } from '../server/db.js';

async function main() {
  const rows = await query(`
    SELECT o.sample_id, o.style, o.status_sample, 
           d.date_fabric_received, d.date_actual_pattern_ready, d.date_actual_cutting, 
           d.actual_sewing_start, d.trim_status
    FROM sample_orders o
    LEFT JOIN sample_order_details d ON o.sample_id = d.sample_id
    WHERE 
      (d.date_actual_cutting IS NOT NULL OR o.status_sample IN ('CUTTING', 'PRINT_EMBRO'))
      AND (d.actual_sewing_start IS NULL AND o.status_sample NOT IN ('SEWING', 'WASHING', 'QC', 'COMPLETED'))
  `);

  console.log(`=== 15 SAMPLE SUDAH POTONG BELUM SEWING ===`);
  console.table(rows);

  if (pool) await pool.end();
}

main().catch(console.error);

