import { query, pool, testConnection } from '../server/db.js';

async function main() {
  console.log('Testing MySQL connection...');
  const connected = await testConnection();
  if (!connected) {
    console.log('Could not connect to MySQL. Make sure MySQL is running in XAMPP.');
    process.exit(1);
  }

  console.log('Fetching sample orders and their status...');
  const rows = await query(`
    SELECT o.sample_id, o.status_sample, d.date_actual_cutting, d.actual_sewing_start, 
           d.date_fabric_received, d.date_actual_pattern_ready, d.trim_status, d.date_trims_received
    FROM sample_orders o
    LEFT JOIN sample_order_details d ON o.sample_id = d.sample_id
  `);
  console.log(`Found ${rows.length} sample orders:`);
  console.table(rows);

  // 1. Ketentuan 2: Sudah sewing (status SEWING, WASHING, QC, COMPLETED atau actual_sewing_start != NULL)
  // Pola, Marker, Kain, Trims = OK
  console.log('\nUpdating records yang sudah SEWING (Pola, Marker, Kain, Trims -> OK)...');
  const resSewing = await query(`
    UPDATE sample_order_details d
    JOIN sample_orders o ON o.sample_id = d.sample_id
    SET 
      d.date_fabric_received = IFNULL(d.date_fabric_received, IFNULL(DATE(d.date_actual_cutting), IFNULL(d.plan_pattern_ready, o.received_sr_date))),
      d.date_actual_pattern_ready = IFNULL(d.date_actual_pattern_ready, IFNULL(DATE(d.date_actual_cutting), IFNULL(d.plan_pattern_ready, o.received_sr_date))),
      d.date_actual_cutting = IFNULL(d.date_actual_cutting, IFNULL(d.actual_sewing_start, IFNULL(d.plan_cutting, NOW()))),
      d.trim_status = 'RECEIVED',
      d.date_trims_received = IFNULL(d.date_trims_received, IFNULL(DATE(d.actual_sewing_start), CURDATE())),
      d.updated_at = NOW()
    WHERE 
      o.status_sample IN ('SEWING', 'WASHING', 'QC', 'COMPLETED')
      OR d.actual_sewing_start IS NOT NULL
  `);
  console.log('Sewing update result:', resSewing.message || `Affected rows: ${resSewing.affectedRows}`);

  // 2. Ketentuan 1: Sudah potong belum sewing (status CUTTING, PRINT_EMBRO atau date_actual_cutting != NULL tapi belum sewing)
  // Pola, Marker, Kain = OK, Trims = Belum
  console.log('\nUpdating records yang sudah POTONG tapi belum SEWING (Pola, Marker, Kain -> OK, Trims -> Belum)...');
  const resCutting = await query(`
    UPDATE sample_order_details d
    JOIN sample_orders o ON o.sample_id = d.sample_id
    SET 
      d.date_fabric_received = IFNULL(d.date_fabric_received, IFNULL(DATE(d.date_actual_cutting), IFNULL(d.plan_pattern_ready, o.received_sr_date))),
      d.date_actual_pattern_ready = IFNULL(d.date_actual_pattern_ready, IFNULL(DATE(d.date_actual_cutting), IFNULL(d.plan_pattern_ready, o.received_sr_date))),
      d.date_actual_cutting = IFNULL(d.date_actual_cutting, IFNULL(d.plan_cutting, NOW())),
      d.trim_status = 'NOT_RECEIVED',
      d.date_trims_received = NULL,
      d.updated_at = NOW()
    WHERE 
      (o.status_sample IN ('CUTTING', 'PRINT_EMBRO') OR d.date_actual_cutting IS NOT NULL)
      AND o.status_sample NOT IN ('SEWING', 'WASHING', 'QC', 'COMPLETED')
      AND d.actual_sewing_start IS NULL
  `);
  console.log('Cutting update result:', resCutting.message || `Affected rows: ${resCutting.affectedRows}`);

  // Tampilkan data setelah update
  const updatedRows = await query(`
    SELECT o.sample_id, o.status_sample, d.date_actual_cutting, d.actual_sewing_start, 
           d.date_fabric_received, d.date_actual_pattern_ready, d.trim_status, d.date_trims_received
    FROM sample_orders o
    LEFT JOIN sample_order_details d ON o.sample_id = d.sample_id
  `);
  console.log('\nData setelah update:');
  console.table(updatedRows);

  if (pool) await pool.end();
  console.log('\nDone successfully!');
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
