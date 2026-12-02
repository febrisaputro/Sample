import mysql from 'mysql2/promise';

async function main() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'sample_room_db'
  });

  const [rows] = await conn.query(`
    SELECT o.sample_id, o.status_sample as current_status,
      CASE
        WHEN o.status_sample IN ('ON_HOLD', 'CANCELLED') THEN o.status_sample
        WHEN d.actual_submit IS NOT NULL THEN 'COMPLETED'
        WHEN d.actual_qc_completed IS NOT NULL THEN 'QC'
        WHEN d.date_washing_received IS NOT NULL OR d.date_washing_send IS NOT NULL THEN 'WASHING'
        WHEN d.actual_sewing_start IS NOT NULL OR d.actual_sewing_finish IS NOT NULL THEN 'SEWING'
        WHEN d.date_embro_print_received IS NOT NULL OR d.date_embro_print_send IS NOT NULL THEN 'PRINT_EMBRO'
        WHEN d.date_actual_cutting IS NOT NULL THEN 'CUTTING'
        ELSE 'DRAFT'
      END as derived_stage,
      d.actual_submit, d.actual_qc_completed, d.date_washing_received, 
      d.actual_sewing_start, d.date_actual_cutting, d.date_fabric_received
    FROM sample_orders o
    LEFT JOIN sample_order_details d ON o.sample_id = d.sample_id
  `);

  const stageCounts = {};
  for (const r of rows) {
    stageCounts[r.derived_stage] = (stageCounts[r.derived_stage] || 0) + 1;
  }
  console.log('--- DERIVED STAGES FROM ACTUAL DATES ---');
  console.log(stageCounts);

  await conn.end();
}

main().catch(console.error);

