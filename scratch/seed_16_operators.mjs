import { query } from '../server/db.js';

const ALL_TYPES = ['PROTO', 'LR', 'FIT/QR', 'MA', 'PPS', 'GMT', 'PHS', 'SMS'];
const NON_FIT_PPS = ['PROTO', 'LR', 'MA', 'GMT', 'PHS', 'SMS'];
const GMT_MA_PROTO = ['GMT', 'MA', 'PROTO'];
const GMT_MA = ['GMT', 'MA'];

const OPERATORS_DATA = [
  { operator_id: 'OP-001', name: 'Nanik', skill_level: 'INTERMEDIATE', specialties: ALL_TYPES },
  { operator_id: 'OP-002', name: 'Siti', skill_level: 'INTERMEDIATE', specialties: ALL_TYPES },
  { operator_id: 'OP-003', name: 'Ika', skill_level: 'INTERMEDIATE', specialties: ALL_TYPES },
  { operator_id: 'OP-004', name: 'Inun', skill_level: 'INTERMEDIATE', specialties: ALL_TYPES },
  { operator_id: 'OP-005', name: 'Tina', skill_level: 'INTERMEDIATE', specialties: NON_FIT_PPS },
  { operator_id: 'OP-006', name: 'Alfi', skill_level: 'INTERMEDIATE', specialties: GMT_MA_PROTO },
  { operator_id: 'OP-007', name: 'Enjel', skill_level: 'JUNIOR', specialties: GMT_MA },
  { operator_id: 'OP-008', name: 'Aisah', skill_level: 'SENIOR', specialties: ALL_TYPES },
  { operator_id: 'OP-009', name: 'Wini', skill_level: 'INTERMEDIATE', specialties: NON_FIT_PPS },
  { operator_id: 'OP-010', name: 'Noviana', skill_level: 'INTERMEDIATE', specialties: ALL_TYPES },
  { operator_id: 'OP-011', name: 'Titis', skill_level: 'INTERMEDIATE', specialties: ALL_TYPES },
  { operator_id: 'OP-012', name: 'Farhan', skill_level: 'JUNIOR', specialties: GMT_MA },
  { operator_id: 'OP-013', name: 'Girly', skill_level: 'INTERMEDIATE', specialties: ALL_TYPES },
  { operator_id: 'OP-014', name: 'Retno', skill_level: 'INTERMEDIATE', specialties: NON_FIT_PPS },
  { operator_id: 'OP-015', name: 'Harti', skill_level: 'INTERMEDIATE', specialties: ALL_TYPES },
  { operator_id: 'OP-016', name: 'Ayu', skill_level: 'SENIOR', specialties: ALL_TYPES }
];

async function main() {
  try {
    console.log('Inserting 16 operators into sample_room_db.operators...');

    // Clear previous placeholder/test operator(s)
    await query('DELETE FROM operators');

    for (const op of OPERATORS_DATA) {
      await query(
        `INSERT INTO operators (id, operator_id, name, skill_level, specialties, is_available, daily_capacity_minutes)
         VALUES (?, ?, ?, ?, ?, 1, 480)`,
        [op.operator_id, op.operator_id, op.name, op.skill_level, JSON.stringify(op.specialties)]
      );
      console.log(`[OK] Inserted ${op.operator_id} - ${op.name} (${op.skill_level})`);
    }

    const insertedRows = await query('SELECT operator_id, name, skill_level, specialties, is_available FROM operators ORDER BY operator_id ASC');
    console.log(`\nTotal operators in DB: ${insertedRows.length}`);
    console.table(insertedRows.map(r => ({
      ID: r.operator_id,
      Nama: r.name,
      Keahlian: r.skill_level,
      Spesialisasi: typeof r.specialties === 'string' ? r.specialties : JSON.stringify(r.specialties)
    })));

    process.exit(0);
  } catch (err) {
    console.error('Error inserting operators:', err);
    process.exit(1);
  }
}

main();

