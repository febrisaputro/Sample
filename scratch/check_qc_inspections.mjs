import { query } from '../server/db.js';

async function main() {
  try {
    const qcRows = await query(`SELECT COUNT(*) as cnt FROM qc_inspections`);
    console.log('qc_inspections count:', qcRows[0].cnt);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

