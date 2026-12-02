import { query } from '../server/db.js';

async function main() {
  try {
    const dtlWithOp = await query(`
      SELECT sample_id, operator_name, operator_assignments 
      FROM sample_order_details 
      WHERE operator_name LIKE '%SUPRAPTI%' OR operator_assignments LIKE '%OP-001%'
    `);
    console.log('Details referencing SUPRAPTI or OP-001:', dtlWithOp);

    const logsWithOp = await query(`
      SELECT * FROM scan_logs 
      WHERE operator_ids LIKE '%OP-001%' OR notes LIKE '%SUPRAPTI%'
    `);
    console.log('Logs referencing SUPRAPTI or OP-001:', logsWithOp);

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

