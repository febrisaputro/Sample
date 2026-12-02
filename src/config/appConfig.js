// Konfigurasi global aplikasi SRMS
//
// DEMO_MODE = false (DEFAULT untuk development & live database)
//   -> Aplikasi terhubung penuh ke database MySQL via API backend Express (npm run server).
//   -> Seluruh data (SELECT, entry / INSERT, UPDATE, DELETE) bersumber langsung dari MySQL.
//
// DEMO_MODE = true
//   -> Aplikasi memakai preset data dummy lokal di folder `src/data/demo/` tanpa database.
//   -> Data dummy tersimpan aman di local folder dan tidak disimpan ke database MySQL.
//
// Toggle dapat dilakukan dengan:
// 1. Mengubah nilai DEMO_MODE di file ini
// 2. Atau lewat environment variable: VITE_DEMO_MODE=true / false
const envFlag = typeof import.meta !== 'undefined' && import.meta.env
  ? import.meta.env.VITE_DEMO_MODE
  : undefined;

export const DEMO_MODE = envFlag === undefined ? false : String(envFlag).toLowerCase() === 'true';

