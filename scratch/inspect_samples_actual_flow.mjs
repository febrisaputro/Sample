import mysql from 'mysql2/promise';

async function main() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'sample_room_db'
  });

  const [samples] = await conn.query(`
    SELECT o.sample_id, o.style, o.status_sample, 
           d.date_fabric_received, d.date_actual_cutting, d.actual_sewing_start, 
           d.actual_sewing_finish, d.date_washing_received, d.actual_qc_completed, d.actual_submit
    FROM sample_orders o
    JOIN sample_order_details d ON o.sample_id = d.sample_id
    WHERE d.actual_submit IS NOT NULL
    LIMIT 15
  `);

  console.log('--- SAMPLES WITH ACTUAL SUBMIT (Count: ' + samples.length + ') ---');
  console.log(samples);

  await conn.end();
}

main().catch(console.error);

