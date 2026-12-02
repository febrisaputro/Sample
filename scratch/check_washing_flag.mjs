import { query } from '../server/db.js';

async function main() {
  try {
    const res = await query(`
      SELECT o.washing, COUNT(*) as cnt 
      FROM sample_orders o
      JOIN sample_order_details d ON o.sample_id = d.sample_id
      WHERE d.date_washing_send IS NOT NULL
      GROUP BY o.washing
    `);
    console.table(res);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

