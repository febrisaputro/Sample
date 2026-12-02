import mysql from 'mysql2/promise';

async function main() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'sample_room_db'
  });

  const [rows] = await conn.query(`
    SELECT sample_id, date_fabric_received, date_trims_received, date_actual_pattern_ready, date_actual_cutting,
           actual_sewing_start, actual_sewing_finish, date_washing_send, date_washing_received, 
           actual_qc_completed, actual_submit
    FROM sample_order_details
    WHERE date_fabric_received IS NOT NULL
       OR date_trims_received IS NOT NULL
       OR date_actual_pattern_ready IS NOT NULL
       OR date_actual_cutting IS NOT NULL
       OR actual_sewing_start IS NOT NULL
       OR actual_sewing_finish IS NOT NULL
       OR date_washing_send IS NOT NULL
       OR date_washing_received IS NOT NULL
       OR actual_qc_completed IS NOT NULL
       OR actual_submit IS NOT NULL
  `);

  console.log('Total samples with actual dates:', rows.length);
  console.log('Sample rows:', rows.slice(0, 10));

  await conn.end();
}

main().catch(console.error);
