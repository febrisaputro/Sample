import { query, pool } from '../server/db.js';

async function main() {
  const [sewingCheck] = await query(`
    SELECT 
      COUNT(*) as total_sewing,
      SUM(CASE WHEN d.date_fabric_received IS NOT NULL THEN 1 ELSE 0 END) as kain_ok,
      SUM(CASE WHEN d.date_actual_pattern_ready IS NOT NULL THEN 1 ELSE 0 END) as pola_ok,
      SUM(CASE WHEN d.date_actual_cutting IS NOT NULL THEN 1 ELSE 0 END) as marker_ok,
      SUM(CASE WHEN d.trim_status = 'RECEIVED' THEN 1 ELSE 0 END) as trims_ok
    FROM sample_orders o
    LEFT JOIN sample_order_details d ON o.sample_id = d.sample_id
    WHERE d.actual_sewing_start IS NOT NULL OR o.status_sample IN ('SEWING', 'WASHING', 'QC', 'COMPLETED')
  `);

  console.log('=== VERIFIKASI 87 SAMPLE SUDAH SEWING ===');
  console.table(sewingCheck);

  if (pool) await pool.end();
}

main().catch(console.error);

