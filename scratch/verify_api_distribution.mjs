import { query } from '../server/db.js';
import { resolveEffectiveStage } from '../server/routes/sampleOrders.js';

async function main() {
  try {
    const rows = await query(`
      SELECT o.*, d.*
      FROM sample_orders o
      LEFT JOIN sample_order_details d ON o.sample_id = d.sample_id
    `);

    console.log(`Fetched ${rows.length} rows.`);

    const stageSummary = {};
    for (const r of rows) {
      const stage = resolveEffectiveStage(r);
      stageSummary[stage] = (stageSummary[stage] || 0) + 1;
    }

    console.log('API Sample Orders stage distribution:');
    console.table(stageSummary);

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

