import { query } from '../server/db.js';

async function main() {
  try {
    const rows = await query(`SELECT * FROM operators`);
    console.log(`Current operators in DB: ${rows.length}`);
    console.table(rows);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

