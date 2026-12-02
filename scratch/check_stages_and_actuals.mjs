import mysql from 'mysql2/promise';

async function main() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'sample_room_db'
  });

  const [stages] = await conn.query(`
    SELECT status_sample, COUNT(*) as count
    FROM sample_orders
    GROUP BY status_sample
  `);
  console.log('--- STATUS_SAMPLE IN sample_orders ---');
  console.log(stages);

  const [detailsStages] = await conn.query(`
    SELECT 
      SUM(CASE WHEN actual_submit IS NOT NULL THEN 1 ELSE 0 END) as has_actual_submit,
      SUM(CASE WHEN actual_qc_completed IS NOT NULL THEN 1 ELSE 0 END) as has_actual_qc,
      SUM(CASE WHEN date_washing_received IS NOT NULL OR date_washing_send IS NOT NULL THEN 1 ELSE 0 END) as has_actual_washing,
      SUM(CASE WHEN actual_sewing_start IS NOT NULL OR actual_sewing_finish IS NOT NULL THEN 1 ELSE 0 END) as has_actual_sewing,
      SUM(CASE WHEN date_actual_cutting IS NOT NULL THEN 1 ELSE 0 END) as has_actual_cutting,
      SUM(CASE WHEN date_fabric_received IS NOT NULL OR date_actual_pattern_ready IS NOT NULL THEN 1 ELSE 0 END) as has_actual_material
    FROM sample_order_details
  `);
  console.log('\n--- ACTUAL DATES IN sample_order_details ---');
  console.log(detailsStages);

  await conn.end();
}

main().catch(console.error);

