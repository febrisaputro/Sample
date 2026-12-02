import express from 'express';
import { query, isPostgres } from '../db.js';
import { syncActiveSampleSchedulesInDb } from './sampleOrders.js';

const router = express.Router();

const SELECT_HOLIDAY_SQL = isPostgres
  ? "SELECT id, TO_CHAR(holiday_date, 'YYYY-MM-DD') AS holiday_date, description, created_at FROM company_holidays"
  : "SELECT id, DATE_FORMAT(holiday_date, '%Y-%m-%d') AS holiday_date, description, created_at FROM company_holidays";

let tableChecked = false;
async function ensureTableExists() {
  if (tableChecked) return;
  try {
    if (isPostgres) {
      await query(`
        CREATE TABLE IF NOT EXISTS company_holidays (
          id VARCHAR(50) PRIMARY KEY,
          holiday_date DATE NOT NULL UNIQUE,
          description VARCHAR(255) NOT NULL,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
      `);
    } else {
      await query(`
        CREATE TABLE IF NOT EXISTS \`company_holidays\` (
          \`id\` VARCHAR(50) NOT NULL PRIMARY KEY,
          \`holiday_date\` DATE NOT NULL UNIQUE,
          \`description\` VARCHAR(255) NOT NULL,
          \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
    }
    tableChecked = true;
  } catch (err) {
    console.warn('[Table Check Error - company_holidays]', err.message);
  }
}

const DEFAULT_HOLIDAYS_PRESET = [
  { id: 'HOL-2026-01', holiday_date: '2026-01-01', description: 'Tahun Baru Masehi' },
  { id: 'HOL-2026-02', holiday_date: '2026-02-17', description: 'Tahun Baru Imlek 2577' },
  { id: 'HOL-2026-03', holiday_date: '2026-03-20', description: 'Hari Raya Idul Fitri 1447 H' },
  { id: 'HOL-2026-04', holiday_date: '2026-03-21', description: 'Hari Raya Idul Fitri 1447 H' },
  { id: 'HOL-2026-05', holiday_date: '2026-03-22', description: 'Hari Suci Nyepi' },
  { id: 'HOL-2026-06', holiday_date: '2026-04-03', description: 'Wafat Isa Al Masih' },
  { id: 'HOL-2026-07', holiday_date: '2026-05-01', description: 'Hari Buruh Internasional' },
  { id: 'HOL-2026-08', holiday_date: '2026-05-14', description: 'Kenaikan Isa Al Masih' },
  { id: 'HOL-2026-09', holiday_date: '2026-05-27', description: 'Hari Raya Idul Adha 1447 H' },
  { id: 'HOL-2026-10', holiday_date: '2026-06-01', description: 'Hari Lahir Pancasila' },
  { id: 'HOL-2026-11', holiday_date: '2026-06-16', description: 'Tahun Baru Islam 1448 H' },
  { id: 'HOL-2026-12', holiday_date: '2026-08-17', description: 'Hari Kemerdekaan Republik Indonesia' },
  { id: 'HOL-2026-13', holiday_date: '2026-08-25', description: 'Maulid Nabi Muhammad SAW' },
  { id: 'HOL-2026-14', holiday_date: '2026-12-25', description: 'Hari Raya Natal' }
];

// GET /api/holidays
router.get('/', async (req, res) => {
  try {
    await ensureTableExists();
    const rows = await query(`${SELECT_HOLIDAY_SQL} ORDER BY holiday_date ASC`);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/holidays
router.post('/', async (req, res) => {
  try {
    await ensureTableExists();
    const { id, holiday_date, description } = req.body;
    if (!holiday_date) {
      return res.status(400).json({ success: false, error: 'Tanggal hari libur wajib diisi' });
    }
    if (!description || !description.trim()) {
      return res.status(400).json({ success: false, error: 'Keterangan hari libur wajib diisi' });
    }

    const cleanDate = holiday_date.trim();
    const cleanDesc = description.trim();
    const holidayId = id || `HOL-${Date.now().toString().slice(-4)}`;

    // Check duplicate date
    const existing = await query('SELECT id FROM company_holidays WHERE holiday_date = ?', [cleanDate]);
    if (existing && existing.length > 0) {
      return res.status(400).json({ success: false, error: `Tanggal libur ${cleanDate} sudah terdaftar sebelumnya` });
    }

    await query(
      'INSERT INTO company_holidays (id, holiday_date, description) VALUES (?, ?, ?)',
      [holidayId, cleanDate, cleanDesc]
    );

    await syncActiveSampleSchedulesInDb().catch(() => {});

    const [created] = await query(`${SELECT_HOLIDAY_SQL} WHERE id = ?`, [holidayId]);

    res.status(201).json({ success: true, data: created, message: 'Hari libur berhasil ditambahkan' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/holidays/:id
router.delete('/:id', async (req, res) => {
  try {
    await ensureTableExists();
    const { id } = req.params;
    if (isPostgres && !/^\d{4}-\d{2}-\d{2}$/.test(id)) {
      await query('DELETE FROM company_holidays WHERE id = ?', [id]);
    } else {
      await query('DELETE FROM company_holidays WHERE id = ? OR holiday_date = ?', [id, id]);
    }
    await syncActiveSampleSchedulesInDb().catch(() => {});
    res.json({ success: true, message: 'Hari libur berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/holidays/seed
router.post('/seed', async (req, res) => {
  try {
    await ensureTableExists();
    let inserted = 0;
    for (const hol of DEFAULT_HOLIDAYS_PRESET) {
      const existing = await query('SELECT id FROM company_holidays WHERE holiday_date = ?', [hol.holiday_date]);
      if (!existing || existing.length === 0) {
        await query(
          'INSERT INTO company_holidays (id, holiday_date, description) VALUES (?, ?, ?)',
          [hol.id, hol.holiday_date, hol.description]
        );
        inserted++;
      }
    }

    await syncActiveSampleSchedulesInDb().catch(() => {});

    const rows = await query(`${SELECT_HOLIDAY_SQL} ORDER BY holiday_date ASC`);

    res.json({ 
      success: true, 
      message: `Berhasil menambahkan ${inserted} tanggal libur nasional ke database`,
      data: rows 
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
