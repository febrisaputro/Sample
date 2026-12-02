# SRMS - Sample Room Monitoring & Auto-Planning System

Aplikasi monitoring dan auto-planning sample room garmen berbasis web dengan integrasi Barcode Scanner (Handheld Gun / USB / Bluetooth) dan Kamera Smartphone. Mendukung **Supabase (PostgreSQL + Auth)** untuk deployment publik di **Vercel**, serta tetap kompatibel dengan **MySQL / MariaDB** untuk pengembangan lokal.

> **Untuk AI Agent / Developer Baru**: Baca [`AGENTS.md`](./AGENTS.md) dan [`PROJECT_MAP.md`](./PROJECT_MAP.md) terlebih dahulu agar langsung memahami struktur, skema tabel, API, dan lokasi baris kode tanpa memindai seluruh file project.

---

## ☁️ 1. Panduan Deploy ke Publik (GitHub → Supabase → Vercel)

Project ini sudah disiapkan untuk langsung di-push ke GitHub dan di-deploy ke Vercel + Supabase:

### Langkah A: Setup Database & Auth di Supabase
1. Buat project baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor → New Query**, copy-paste seluruh isi file **[`supabase/schema.sql`](./supabase/schema.sql)**, lalu klik **Run** (membuat 16 tabel, index, trigger, dan RLS).
3. Buka **Project Settings → API** dan catat:
   - `Project URL` (`SUPABASE_URL` / `VITE_SUPABASE_URL`)
   - `anon public key` (`SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY`)
4. Buka **Project Settings → Database → Connection string → URI (Transaction Pooler, port `6543`)** dan catat `DATABASE_URL` (ganti `[YOUR-PASSWORD]` dengan password database Supabase Anda).
5. Buka **Authentication → Users → Add User** untuk membuat akun login tim Sample Room. Setelah akun tim dibuat, Anda dapat mematikan *Allow new users to sign up* di **Authentication → Providers → Email** agar publik tidak bisa mendaftar sembarangan.

### Langkah B: Push ke GitHub
File `.gitignore` sudah dikonfigurasi agar `node_modules/`, `dist/`, `.env`, dan folder `backup mysql/` tidak ikut ter-upload ke GitHub.
```bash
git init
git add .
git commit -m "Initial commit: SRMS ready for Vercel + Supabase"
git branch -M main
git remote add origin https://github.com/<username>/<repo-name>.git
git push -u origin main
```

### Langkah C: Deploy di Vercel
1. Login ke [Vercel](https://vercel.com) → **Add New Project** → Import repository GitHub Anda.
2. Framework preset otomatis terdeteksi sebagai **Vite** (konfigurasi lengkap sudah ada di [`vercel.json`](./vercel.json) dan [`api/index.js`](./api/index.js)).
3. Tambahkan **Environment Variables** di Vercel (lihat template di [`.env.example`](./.env.example)):
   - `VITE_API_BASE_URL` = `/api`
   - `VITE_SUPABASE_URL` = *(Project URL Supabase Anda)*
   - `VITE_SUPABASE_ANON_KEY` = *(Anon public key Supabase Anda)*
   - `VITE_DEMO_MODE` = `false`
   - `DATABASE_URL` = *(URI Transaction Pooler port 6543 dari Supabase)*
   - `SUPABASE_URL` = *(Project URL Supabase Anda)*
   - `SUPABASE_ANON_KEY` = *(Anon public key Supabase Anda)*
   - `REQUIRE_AUTH` = `true`
   - `ALLOWED_ORIGINS` = `https://<nama-project-anda>.vercel.app`
4. Klik **Deploy**.

---

## 💻 2. Menjalankan Secara Lokal

### Opsi A: Lokal terhubung ke Supabase
Salin `.env.example` menjadi `.env` di root project dan isi kredensial Supabase Anda, lalu jalankan:
```bash
npm install
npm run server   # Backend API di http://localhost:5000
npm run dev      # Frontend Vite di http://localhost:3000 (proxy /api -> 5000)
```

### Opsi B: Lokal dengan MySQL / MariaDB (XAMPP / Laragon)
1. Import [`schema_mysql.sql`](./schema_mysql.sql) ke MySQL lokal.
2. Pastikan `.env` root tidak mengisi `DATABASE_URL`, dan sesuaikan [`server/.env`](./server/.env) berdasarkan [`server/.env.example`](./server/.env.example):
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=sample_room_db
   DB_PORT=3306
   REQUIRE_AUTH=false
   ```
3. Jalankan `npm run server` dan `npm run dev` secara bersamaan.

### Opsi C: Mode Demo Offline (Tanpa Database)
Ubah `VITE_DEMO_MODE=true` di `.env` atau ubah `DEMO_MODE` di [`src/config/appConfig.js`](./src/config/appConfig.js) untuk presentasi menggunakan dataset dummy lokal Ann Taylor ([`src/data/demo/`](./src/data/demo/demoData.js)).

---

## 📡 3. Dokumentasi Endpoint & Skema Lengkap

Lihat daftar lengkap seluruh 16 tabel database, 30+ endpoint REST API, serta alur logika bisnis di **[`PROJECT_MAP.md`](./PROJECT_MAP.md)**.
