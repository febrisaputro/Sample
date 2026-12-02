import { query } from '../server/db.js';

async function main() {
  try {
    console.log('Checking & migrating columns for Hold & Cancel in sample_order_details...');

    const columnsToAdd = [
      { col: 'hold_reason', ddl: 'ADD COLUMN `hold_reason` TEXT NULL AFTER `trim_notes`' },
      { col: 'hold_date', ddl: 'ADD COLUMN `hold_date` DATETIME NULL AFTER `hold_reason`' },
      { col: 'cancel_reason', ddl: 'ADD COLUMN `cancel_reason` TEXT NULL AFTER `hold_date`' },
      { col: 'cancel_date', ddl: 'ADD COLUMN `cancel_date` DATETIME NULL AFTER `cancel_reason`' },
      { col: 'previous_stage', ddl: 'ADD COLUMN `previous_stage` VARCHAR(50) NULL AFTER `cancel_date`' }
    ];

    for (const item of columnsToAdd) {
      const existing = await query(`SHOW COLUMNS FROM \`sample_order_details\` LIKE '${item.col}'`);
      if (!existing || existing.length === 0) {
        await query(`ALTER TABLE \`sample_order_details\` ${item.ddl}`);
        console.log(`[Added Column]: ${item.col}`);
      } else {
        console.log(`[Column Exists]: ${item.col}`);
      }
    }

    const desc = await query('DESCRIBE sample_order_details');
    const cols = desc.map(c => c.Field);
    console.log('Hold/Cancel columns present:', ['hold_reason', 'hold_date', 'cancel_reason', 'cancel_date', 'previous_stage'].filter(c => cols.includes(c)));

    process.exit(0);
  } catch (err) {
    console.error('Migration error:', err);
    process.exit(1);
  }
}

main();

