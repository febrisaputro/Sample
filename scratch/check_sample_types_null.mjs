import { query } from '../server/db.js';

async function main() {
  try {
    const nullSampleTypes = await query(`SELECT COUNT(*) as cnt FROM sample_orders WHERE sample_type IS NULL OR sample_type = ''`);
    console.log(`Orders with null or empty sample_type: ${nullSampleTypes[0].cnt}`);

    // Let's also check if any sample_type is 'DRAFT'
    const draftTypes = await query(`SELECT sample_id, sample_type, status_sample FROM sample_orders WHERE sample_type = 'DRAFT'`);
    console.log('Orders with sample_type = DRAFT:', draftTypes);

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

