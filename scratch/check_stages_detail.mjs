import { query } from '../server/db.js';

async function main() {
  try {
    const rows = await query(`
      SELECT 
        o.sample_id, 
        o.sample_type, 
        o.status_sample, 
        d.date_actual_cutting, 
        d.date_embro_print_send,
        d.date_embro_print_received,
        d.actual_sewing_start, 
        d.actual_sewing_finish, 
        d.date_washing_send,
        d.date_washing_received,
        d.actual_qc_completed, 
        d.actual_submit,
        d.actual_complete
      FROM sample_orders o
      LEFT JOIN sample_order_details d ON o.sample_id = d.sample_id
    `);

    console.log(`Total sample_orders: ${rows.length}`);

    const stagesCount = {
      COMPLETED: 0,
      QC: 0,
      WASHING: 0,
      SEWING: 0,
      PRINT_EMBRO: 0,
      CUTTING: 0,
      DRAFT: 0
    };

    const details = [];

    for (const r of rows) {
      let stage = 'DRAFT';
      if (r.actual_submit || r.actual_complete) {
        stage = 'COMPLETED';
      } else if (r.actual_qc_completed) {
        stage = 'QC';
      } else if (r.date_washing_received || r.date_washing_send) {
        stage = 'WASHING';
      } else if (r.actual_sewing_start || r.actual_sewing_finish) {
        stage = 'SEWING';
      } else if (r.date_embro_print_received || r.date_embro_print_send) {
        stage = 'PRINT_EMBRO';
      } else if (r.date_actual_cutting) {
        stage = 'CUTTING';
      }
      stagesCount[stage]++;
      details.push({ id: r.sample_id, stage, status_sample: r.status_sample, sample_type: r.sample_type });
    }

    console.log('Stage distribution based on actual dates:');
    console.table(stagesCount);

    console.log('Sample of first 10:');
    console.table(details.slice(0, 10));

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

