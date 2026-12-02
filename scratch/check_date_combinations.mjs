import { query } from '../server/db.js';

async function main() {
  try {
    const res = await query(`
      SELECT 
        o.sample_id,
        o.washing as order_washing,
        d.date_actual_cutting IS NOT NULL as has_cut,
        d.actual_sewing_start IS NOT NULL as has_sew_start,
        d.actual_sewing_finish IS NOT NULL as has_sew_finish,
        d.date_washing_send IS NOT NULL as has_wash_send,
        d.date_washing_received IS NOT NULL as has_wash_rcv,
        d.actual_qc_completed IS NOT NULL as has_qc,
        d.actual_submit IS NOT NULL as has_submit
      FROM sample_orders o
      JOIN sample_order_details d ON o.sample_id = d.sample_id
    `);

    const summary = {};
    for (const r of res) {
      const key = `cut:${r.has_cut ? 1 : 0} sewStart:${r.has_sew_start ? 1 : 0} sewFin:${r.has_sew_finish ? 1 : 0} washSend:${r.has_wash_send ? 1 : 0} washRcv:${r.has_wash_rcv ? 1 : 0} qc:${r.has_qc ? 1 : 0} submit:${r.has_submit ? 1 : 0}`;
      summary[key] = (summary[key] || 0) + 1;
    }

    console.table(summary);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

