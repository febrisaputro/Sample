import mysql from 'mysql2/promise';
import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env first (jika ada), lalu server/.env sebagai fallback lokal
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
dotenv.config({ path: path.join(__dirname, '.env') });

// Pastikan kolom DATE PostgreSQL (OID 1082) dikembalikan sebagai string 'YYYY-MM-DD'
// agar tidak bergeser 1 hari akibat konversi timezone UTC di server serverless.
if (pg?.types?.setTypeParser) {
  pg.types.setTypeParser(1082, (val) => val);
}

const connectionString = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL || '';
export const isPostgres = Boolean(connectionString);
export const DB_DIALECT = isPostgres ? 'postgres' : 'mysql';

let mysqlPool = null;
let pgPool = null;
let isConnected = false;

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'sample_room_db',
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true
};

if (isPostgres) {
  try {
    const isLocalPg = /localhost|127\.0\.0\.1/i.test(connectionString);
    pgPool = new pg.Pool({
      connectionString,
      ssl: isLocalPg ? false : { rejectUnauthorized: false },
      max: Number(process.env.PG_POOL_MAX) || 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000
    });
  } catch (err) {
    console.error('[PostgreSQL Error] Gagal membuat connection pool:', err.message);
  }
} else {
  try {
    mysqlPool = mysql.createPool(dbConfig);
  } catch (err) {
    console.error('[MySQL Error] Gagal membuat connection pool:', err.message);
  }
}

/**
 * Konversi placeholder '?' gaya MySQL menjadi '$1, $2, ...' untuk PostgreSQL,
 * dengan tetap mengabaikan tanda '?' di dalam literal string single-quote.
 */
function convertPlaceholdersToPg(sql) {
  let index = 0;
  let inSingleQuote = false;
  let out = '';

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && sql[i - 1] !== '\\') {
      inSingleQuote = !inSingleQuote;
      out += ch;
    } else if (ch === '?' && !inSingleQuote) {
      index += 1;
      out += `$${index}`;
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Helper parameter boolean agar kompatibel untuk PostgreSQL (boolean) & MySQL (1/0)
 */
export function boolParam(val) {
  return isPostgres ? Boolean(val) : (val ? 1 : 0);
}

export async function testConnection() {
  if (isPostgres) {
    if (!pgPool) return false;
    try {
      await pgPool.query('SELECT 1');
      isConnected = true;
      return true;
    } catch (err) {
      isConnected = false;
      console.warn(`[PostgreSQL Warning] Tidak dapat terhubung ke Supabase/PostgreSQL (${err.code || err.message}).`);
      return false;
    }
  }

  if (!mysqlPool) return false;
  try {
    const connection = await mysqlPool.getConnection();
    await connection.ping();
    connection.release();
    isConnected = true;
    console.log(`[MySQL OK] Berhasil terhubung ke database "${dbConfig.database}" di ${dbConfig.host}:${dbConfig.port}`);
    return true;
  } catch (err) {
    isConnected = false;
    console.warn(`[MySQL Warning] Tidak dapat terhubung ke MySQL (${err.code || err.message}).`);
    console.warn(`[MySQL Hint] Jika menggunakan XAMPP/Laragon, pastikan modul MySQL sudah di-Start dan file "schema_mysql.sql" telah diimpor.`);
    return false;
  }
}

export async function query(sql, params = []) {
  if (isPostgres) {
    if (!pgPool) {
      throw new Error('DATABASE_OFFLINE: PostgreSQL pool belum terinisialisasi. Periksa DATABASE_URL.');
    }
    const pgSql = convertPlaceholdersToPg(sql);
    const result = await pgPool.query(pgSql, params);
    isConnected = true;
    const rows = result.rows || [];
    Object.defineProperty(rows, 'affectedRows', {
      value: result.rowCount ?? 0,
      enumerable: false,
      configurable: true
    });
    return rows;
  }

  if (!mysqlPool || !isConnected) {
    const ok = await testConnection();
    if (!ok) {
      throw new Error(`DATABASE_OFFLINE: MySQL tidak terhubung di ${dbConfig.host}:${dbConfig.port}`);
    }
  }
  const [rows] = await mysqlPool.execute(sql, params);
  return rows;
}

const pool = isPostgres ? pgPool : mysqlPool;
export { pool, isConnected };
