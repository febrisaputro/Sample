import { query } from '../server/db.js';

async function main() {
  try {
    const cols = await query(`DESCRIBE sample_order_details`);
    console.table(cols);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

