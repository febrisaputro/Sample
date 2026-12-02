import { query } from '../server/db.js';

async function main() {
  try {
    const res1 = await query(`SELECT sample_type, COUNT(*) as cnt FROM sample_orders GROUP BY sample_type`);
    console.log('sample_type values:');
    console.table(res1);

    const res2 = await query(`SELECT status_sample, COUNT(*) as cnt FROM sample_orders GROUP BY status_sample`);
    console.log('status_sample values:');
    console.table(res2);

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

