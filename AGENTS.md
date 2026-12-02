# SRMS — AI Agent Guide & Token-Saving Rules

**Project**: Sample Room Monitoring & Auto-Planning System (SRMS) for garment sample production.
**Stack**: React 19 + Vite 6 (`src/`), Express 5 (`server/`, Vercel entry `api/index.js`), Dual DB (`pg` for Supabase PostgreSQL primary + `mysql2` for local MySQL fallback), Supabase Auth (`@supabase/supabase-js`).

---

## 1. Mandatory Token-Saving Workflow

Some UI and route files are very large (`PreProductionFollowUp.jsx` = 3,739 lines, `NewSampleModal.jsx` = 2,401 lines, `MasterDataManager.jsx` = 2,158 lines, `App.jsx` = ~2,175 lines, `sampleOrders.js` = ~2,045 lines, `AutoPlanningEngine.jsx` = 1,808 lines).

1. **NEVER read whole files blindly or scan the entire repository.**
2. **Read `PROJECT_MAP.md` first** (only the relevant section) to get exact file paths and line ranges.
3. **Always read with `StartLine`/`EndLine` ranges** (or `rg -n` first) targeting only the function/section you need.
4. **NEVER inspect or modify `node_modules/`, `dist/`, or `backup mysql/`**. Ignore `scratch/` (legacy one-off MySQL check scripts) unless asked.

---

## 2. Quick Task-to-File Router

| User Request Area | Primary Files & Exact Targets |
|---|---|
| **Auth / Login / Public Security** | `src/lib/supabaseClient.js`, `src/components/AuthGate.jsx`, `src/App.jsx` (L174-245, L1564-1585), `server/middleware/security.js` |
| **App Shell / Tabs / KPIs / Global State** | `src/App.jsx` (state L153-180, handlers L286-1556, layout/tabs L1586-2175) |
| **API Client / Fetch / Auth Headers** | `src/services/api.js` (L1-160), `vite.config.js` (`/api` proxy) |
| **Kanban Pipeline / Hold / Resume / Cancel** | `src/components/KanbanPipeline.jsx`, `src/components/SampleDetailModal.jsx` (Hold/Cancel L147-186, L1078-1276), `server/routes/sampleOrders.js` (L1364-1545) |
| **Sample Detail / Actual Dates / Barcode Tag** | `src/components/SampleDetailModal.jsx` (L44-1076), `server/routes/sampleOrders.js` (L1904-2031) |
| **New Sample Form & 31-Col Excel Upload** | `src/components/NewSampleModal.jsx` (parsers L166-273, Excel L275-817, manual L820-1014, UI L1019-2401), `server/routes/sampleOrders.js` (L648-1363) |
| **Auto-Planning Gantt / Replan / Setting Start** | `src/utils/workingDays.js` (L287-722), `src/components/AutoPlanningEngine.jsx` (handlers L112-442, Gantt L774-1471, modals L1473-1806), `server/routes/sampleOrders.js` (L498-582, L1715-1850) |
| **Urgent Order What-If Simulation** | `src/utils/simulationEngine.js`, `src/components/PlanningSimulationView.jsx`, `src/App.jsx` (L719-746) |
| **Pre-Production PO Follow-Up & 14 Milestones** | `src/components/PreProductionFollowUp.jsx` (config L46-231, Excel L506-834, modals L858-1093 & L2376-3739, table L1454-2375), `server/routes/preProduction.js` |
| **Buyer Feedback** | `src/components/BuyerFeedbackManager.jsx`, `server/routes/buyerFeedbacks.js` |
| **QC Inspection & Photo/PDF Upload** | `src/components/QcInspectionSuite.jsx`, `server/routes/qc.js` |
| **Barcode Scanner (Camera & USB Gun)** | `src/components/ScannerModal.jsx`, `src/utils/audio.js`, `server/routes/scan.js`, `server/routes/scanLogs.js` |
| **Material Readiness Gate** | `src/components/MaterialReadinessGate.jsx`, `server/routes/sampleOrders.js` (L1651-1714) |
| **Operators & Holidays** | `src/components/OperatorWorkforce.jsx`, `src/components/HolidayManagerModal.jsx`, `server/routes/operators.js`, `server/routes/holidays.js` |
| **Master Data (7 Sub-tabs)** | `src/components/MasterDataManager.jsx`, `server/routes/{buyers,sampleTypes,sizes,productItems,operators,defectAreas,defectTypes}.js` |
| **Database Schema (Supabase vs MySQL)** | `supabase/schema.sql` (authoritative Supabase Postgres), `schema_mysql.sql` (local MySQL), `server/db.js` |
| **Demo Mode (Offline Dummy Data)** | `src/config/appConfig.js`, `src/data/demo/demoData.js` |
| **Vercel Serverless / Deployment** | `vercel.json`, `api/index.js`, `server/app.js`, `.env.example`, `index.html` (CSP) |

---

## 3. Core Architectural Invariants (Do Not Break)

1. **Dual-Database SQL Compatibility (`server/db.js`)**:
   - `isPostgres` is `true` when `DATABASE_URL` or `SUPABASE_DB_URL` is set; otherwise uses `mysql2`.
   - Use `?` placeholders everywhere (`server/db.js` translates `?` -> `$1, $2, ...` for Postgres).
   - **Never** use MySQL-only `IFNULL()`, `CURDATE()`, `IF()`, `DATE_FORMAT()`, or raw `1`/`0` for `BOOLEAN` columns. Use `COALESCE()`, `CURRENT_DATE`, `boolParam(val)`, and explicit `if (isPostgres) ... else ...` branches for `ON CONFLICT` / `ON DUPLICATE KEY UPDATE`, `UPDATE ... FROM` / `UPDATE ... JOIN`, and `ADD COLUMN IF NOT EXISTS`.
2. **Sample Order Dual-Alias Contract (`server/routes/sampleOrders.js`)**:
   - Database splits orders into `sample_orders` (Header, Table A) and `sample_order_details` (Tracking/Planning, Table B).
   - `formatSampleOrder()` emits both canonical DB column names and legacy frontend aliases (`id`/`sample_id`, `buyer`/`buyer_name`, `status`/`status_sample`, `received_sr`/`received_sr_date`, `washing`/`has_washing`, `print_embro`/`has_print_embro`, `bounding`/`has_bounding`, `date_actual_cutting`/`actual_cutting`). Preserve aliases when editing either side.
3. **Working Days & Auto-Planning (`src/utils/workingDays.js`)**:
   - Shared by **both** frontend (`App.jsx`, `AutoPlanningEngine.jsx`, `NewSampleModal.jsx`) and backend (`server/routes/sampleOrders.js`).
   - Working days = Monday–Friday excluding `company_holidays`.
   - `calculateFleetSampleSchedules()` schedules in 3 phases: (1) manual `setting_start_date` first, (2) auto orders sorted by `defaultSewingStartDate -> md_priority_level -> created_at -> sample_id` shifted around `availableOperators`, (3) completed/submitted orders without consuming active capacity.
4. **Stage Derivation & Material Gate (`sampleOrders.js` `resolveEffectiveStage`)**:
   - Active stages: `DRAFT -> CUTTING -> PRINT_EMBRO -> SEWING -> WASHING -> QC -> COMPLETED`, plus `ON_HOLD` / `CANCELLED` (preserving `previous_stage`).
   - Sewing+ implies Pattern, Marker, Fabric, and Trims are OK; Cutting/Print-Embro implies Pattern, Marker, Fabric OK.
5. **Pre-Production Sync Lock (`preProduction.js` & `PreProductionFollowUp.jsx`)**:
   - Excel upsert matches existing POs by composite key: `style_number + order_qty + x_fty_date`.
6. **Vercel Payload & Auth Limits**:
   - Vercel Serverless max request body is **4.5 MB** (`QcInspectionSuite.jsx` caps uploads at 3.2 MB raw file size).
   - Never expose `SUPABASE_SERVICE_ROLE_KEY` or `DATABASE_URL` in `VITE_*` client env vars. Keep `supabase/schema.sql` RLS enabled on all 16 tables.

---

## 4. Verification After Edits

- Frontend change: run `npm run build` and ensure zero Vite/Rollup errors.
- Backend change: run `node --check <modified-file>` (and test `server/app.js` / `api/index.js` import).
- Keep this `AGENTS.md` and `PROJECT_MAP.md` updated whenever adding tables, routes, components, or changing file structure.
