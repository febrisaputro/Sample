import { query, pool } from '../server/db.js';

async function main() {
  const [summary] = await query(`
    SELECT 
      COUNT(*) as total,
      -- Sudah sewing
      SUM(CASE WHEN (d.actual_sewing_start IS NOT NULL OR o.status_sample IN ('SEWING', 'WASHING', 'QC', 'COMPLETED')) THEN 1 ELSE 0 END) as sudah_sewing,
      -- Sudah potong belum sewing
      SUM(CASE WHEN (d.date_actual_cutting IS NOT NULL OR o.status_sample IN ('CUTTING', 'PRINT_EMBRO')) 
                    AND (d.actual_sewing_start IS NULL AND o.status_sample NOT IN ('SEWING', 'WASHING', 'QC', 'COMPLETED')) THEN 1 ELSE 0 END) as sudah_potong_belum_sewing,
      -- Belum potong
      SUM(CASE WHEN (d.date_actual_cutting IS NULL AND o.status_sample NOT IN ('CUTTING', 'PRINT_EMBRO', 'SEWING', 'WASHING', 'QC', 'COMPLETED')) THEN 1 ELSE 0 END) as belum_potong,
      -- Trims RECEIVED vs NOT_RECEIVED
      SUM(CASE WHEN d.trim_status = 'RECEIVED' THEN 1 ELSE 0 END) as trims_ok,
      SUM(CASE WHEN d.trim_status = 'NOT_RECEIVED' OR d.trim_status IS NULL THEN 1 ELSE 0 END) as trims_belum,
      -- Pola ready
      SUM(CASE WHEN d.date_actual_pattern_ready IS NOT NULL THEN 1 ELSE 0 END) as pola_ok,
      -- Kain ready
      SUM(CASE WHEN d.date_fabric_received IS NOT NULL THEN 1 ELSE 0 END) as kain_ok,
      -- Marker / cutting ready
      SUM(CASE WHEN d.date_actual_cutting IS NOT NULL THEN 1 ELSE 0 END) as marker_ok
    FROM sample_orders o
    LEFT JOIN sample_order_details d ON o.sample_id = d.sample_id
  `);

  console.log('=== MATERIAL STATUS SUMMARY DI DATABASE ===');
  console.table(summary);

  if (pool) await pool.end();
}

main().catch(console.error);

