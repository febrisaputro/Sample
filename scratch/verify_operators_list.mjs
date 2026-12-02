import { query } from '../server/db.js';

async function main() {
  try {
    const rows = await query('SELECT * FROM operators ORDER BY operator_id ASC');
    console.log(`Verified ${rows.length} operators:`);
    for (const r of rows) {
      console.log(`[${r.operator_id}] ${r.name.padEnd(10)} | Skill: ${r.skill_level.padEnd(12)} | Specialties: ${r.specialties}`);
    }
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();

