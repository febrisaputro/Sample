import { query } from '../server/db.js';

async function main() {
  try {
    const cols = await query('DESCRIBE scan_logs');
    console.table(cols);
    const recent = await query('SELECT * FROM scan_logs ORDER BY scanned_at DESC LIMIT 5');
    console.log('Recent logs:');
    console.table(recent);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

