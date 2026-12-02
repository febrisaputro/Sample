import { query } from '../server/db.js';

async function main() {
  try {
    const types = await query(`SELECT * FROM sample_types`);
    console.log('Sample types in DB:');
    console.table(types);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

