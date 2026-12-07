# SRMS — Project Architecture & Codebase Map

Comprehensive reference map of **Sample Room Monitoring & Auto-Planning System (SRMS)**. Read only the section relevant to your task, then open the target file at the exact line range.

---

## 1. Directory & File Overview

```text
SampleRoom/
├── AGENTS.md                  # AI agent entrypoint, rules & quick router (read first)
├── PROJECT_MAP.md             # This full architecture & line-range atlas
├── README.md                  # Setup & Vercel + Supabase + GitHub deployment guide
├── package.json               # React 19, Vite 6, Express 5, pg, mysql2, @supabase/supabase-js, xlsx
├── vite.config.js             # Port 3000, no-cache headers, proxy /api -> http://localhost:5000
├── vercel.json                # Vercel SPA + /api/(.*) -> /api/index.js serverless rewrite
├── index.html                 # App entry & CSP (allows localhost + *.supabase.co)
├── .env.example               # Root env var template (Vercel + Supabase + Vite)
├── .gitignore                 # Excludes node_modules, dist, .env*, backup mysql/
├── api/
│   └── index.js               # Vercel Serverless entry point (exports Express app)
├── supabase/
│   └── schema.sql             # AUTHORITATIVE 16-table PostgreSQL schema + triggers + RLS
├── schema_mysql.sql           # Legacy/local MySQL 5.7/8.0/MariaDB schema (11 base tables)
├── schema.sql                 # OUTDATED early PostgreSQL draft (8 tables — DO NOT USE, use supabase/schema.sql)
├── clear_data.sql             # MySQL truncate helper script
├── server/
│   ├── .env.example           # Local backend env template
│   ├── app.js                 # Express app setup (security, CORS, /api/health, auth guard, routes)
│   ├── index.js               # Local HTTP server listener (PORT=5000)
│   ├── db.js                  # Dual DB adapter: pg (Supabase Postgres) OR mysql2 (local MySQL)
│   ├── middleware/
│   │   └── security.js        # Security headers, input sanitization, upload check, CORS, Supabase JWT auth
│   └── routes/                # 14 REST route modules (all dual Postgres/MySQL compatible)
├── src/
│   ├── main.jsx               # React root render
│   ├── App.jsx                # Auth gating, global state, API sync, KPI bar, tab routing, modals
│   ├── index.css              # Design system tokens, dark/light themes, Kanban, Gantt, modals (1820 lines)
│   ├── config/appConfig.js    # DEMO_MODE toggle (VITE_DEMO_MODE env or false)
│   ├── lib/supabaseClient.js  # Frontend Supabase client + getAccessToken()
│   ├── services/api.js        # Unified REST client (/api default + Bearer JWT auto-injection)
│   ├── utils/
│   │   ├── workingDays.js     # Core Mon-Fri calendar, holidays, fleet capacity auto-planning engine
│   │   ├── simulationEngine.js# Urgent order insertion & cascading operator load simulator
│   │   └── audio.js           # Web Audio API scanner beep synthesizer
│   ├── data/
│   │   ├── mockData.js        # Initial fallback arrays, STAGES_CONFIG, OPERATOR_SPECIALTIES
│   │   ├── demoData.js        # Re-export of ./demo/demoData.js
│   │   └── demo/demoData.js   # Ann Taylor (ATR) dynamic relative-date demo dataset
│   └── components/            # 14 React components (listed in Section 2)
├── scratch/                   # Legacy ad-hoc MySQL debug scripts (not used by app)
└── backup mysql/              # Local MariaDB binary backup (~80MB+, gitignored — DO NOT TOUCH)
```

---

## 2. Frontend Components & Exact Line Ranges

### `src/App.jsx` (~2,150 lines)
- **Imports & Dependencies**: L1–L151 (`lucide-react`, `supabaseClient`, `AuthGate`, `mockData`, `demoData`, `workingDays`, 12 components, `services/api`).
- **State & Auth Session**: L152–L208 (domain states: `buyers`, `sampleTypes`, `sizes`, `productItems`, `holidays`, `operators`, `defectAreas`, `defectTypes`, `sampleOrders`, `inspections`, `buyerFeedbacks`, `scanLogs`, `preProductionOrders`; `dbStatus`, `authSession`, `authLoading`, `activeTab`).
- **Initial Load & Auth Listeners**: L179–L266 (`supabase.auth.onAuthStateChange`, `checkDb()` calling `/api/health` + 13 GET endpoints).
- **Sample Order Action Handlers**:
  - `handleScanAdvanceStage`: L286–L378
  - `handleHoldSampleOrder`: L381–L439
  - `handleResumeSampleOrder`: L441–L497
  - `handleCancelSampleOrder`: L499–L557
  - `handleAssignOperator`: L559–L602
  - `handleToggleMaterial`: L604–L620
  - `rebalanceActiveSampleOrders` / `handleUpdatePlanning` / `handleReplanSettingStart`: L622–L717
  - `handleApplySimulation` / `handleSyncForecastPcd`: L719–L770
  - `handleSaveInspection` / `handleToggleAvailability`: L772–L803
  - `handleAddSample` / `handleAddBulkSamples` / `handleDeleteSampleOrder` / `handleUpdateActuals`: L805–L921
- **Master Data / PP / Feedback Handlers**:
  - Buyers: L923–L978
  - Sample Types: L980–L1021
  - Sizes: L1022–L1089
  - Product Items: L1091–L1158
  - Holidays: L1160–L1213
  - Operators: L1215–L1290
  - Defect Areas: L1292–L1347
  - Defect Types: L1349–L1404
  - Pre-Production Orders: L1406–L1507
  - Buyer Feedbacks: L1509–L1556
- **KPI Metrics & Auth Gate Render**: L1558–L1585 (`AuthGate` if `!DEMO_MODE && isSupabaseConfigured && !authSession`).
- **Sidebar, Topbar, KPI Cards & Tab Routing**: L1586–L2100 (`KANBAN`, `PLANNING`, `SIMULATION`, `PRE_PRODUCTION`, `BUYER_FEEDBACK`, `MATERIAL`, `QC`, `OPERATORS`, `MASTER`, `LOGS`).
- **Global Modals**: L2101–L2150 (`ScannerModal`, `SampleDetailModal`, `NewSampleModal`).

### `src/components/AuthGate.jsx` (~206 lines)
- Supabase Email/Password Login & Sign-Up gate shown before loading protected production data.

### `src/components/KanbanPipeline.jsx` (309 lines)
- 7-stage Kanban board (`STAGES_CONFIG` from `mockData.js`), `ON_HOLD` dashed amber cards (shown in `previous_stage` column), `CANCELLED` toggleable filter (`showCancelled`), 4-pillar material mini bar, production milestone pills, due date risk indicator.

### `src/components/AutoPlanningEngine.jsx` (1,808 lines)
- **State & Month Nav & Setting Start Drafts**: L45–L135
- **Planning Handlers**:
  - `handleOpenSewingModal`: L137–L147
  - `handleSaveSettingStart` / draft handlers / `handleExecuteReplan`: L150–L287
  - `handleSaveSewingConfig`: L290–L343
  - `handleOpenQuickEdit` / `handleSaveQuickEdit`: L346–L367
  - `handleParseForecast` / `handleExecuteForecastSync`: L370–L442
- **Fleet Schedule & Daily Operator Load Memos**: L444–L515
- **Toolbar, Filter Pills, Legend & Over-Allocation Alert**: L516–L772
- **Gantt Chart Table (Sticky Header + Frozen Left 7 Cols + Mon-Fri Day Cells + Sticky Footer Load Summary)**: L774–L1471
- **Modals**:
  - Modal 1 (Sewing Formula/Operator Config): L1473–L1641
  - Modal 2 (Quick Edit Target Due & PCD): L1643–L1706
  - Modal 3 (Import Forecast PCD CSV/Text): L1708–L1795
  - Modal 4 (`HolidayManagerModal`): L1797–L1806

### `src/components/PlanningSimulationView.jsx` (1,375 lines)
- **Form State & Real-Time `calculateRequiredSewingOperatorsForDueDate` + `runUrgentOrderSimulation`**: L41–L205
- **Form Reset & Apply Simulation to Live Planning (`handleExecuteApply`)**: L207–L286
- **Hero Banner, KPI Row & Urgent Order Input Form**: L288–L638
- **Recommended Operators Card & Impacted Samples List**: L639–L915
- **Simulation Gantt Chart & Footer Daily Load**: L916–L1325
- **Apply Confirmation Modal**: L1326–L1375

### `src/components/PreProductionFollowUp.jsx` (3,739 lines)
- **`REQUIRED_COLUMNS_CONFIG` (10 Excel columns) & `INITIAL_PRE_PRODUCTION_DATA`**: L46–L211
- **Date Helpers (`subtractCalendarDays`, `formatDateOnly`)**: L214–L231
- **Component State, Filters & Pagination**: L233–L389
- **`computeMilestones` (14 left milestone columns linked to `sampleOrders` & `buyerFeedbacks`)**: L408–L489
- **Excel File Reader, Auto-Detect Header Mapping & 3-Field Sync Lock (`style_number + order_qty + x_fty_date`)**: L491–L735
- **Template Download & Full 24+ Col Excel Export**: L737–L834
- **Unified Row Action Modal Handlers (Feedback / Follow-Up / Edit Order)**: L836–L1093
- **Main Layout, Drag-Drop Upload Zone, Loading Overlay & Filter Bar**: L1095–L1453
- **Multi-Tier Table (14 Milestone Cols + 10 PO Entry Cols + Status/Remarks/Action)**: L1454–L2145
- **Pagination Footer**: L2146–L2375
- **Modal 1 (Interactive Excel Header Mapping & Live Preview)**: L2376–L2819
- **Modal 2 (Add/Edit Manual Pre-Production PO)**: L2820–L2998
- **Modal 3 (Unified Row Action: Buyer Feedback / Follow-Up / Locked PO Edit)**: L2999–L3739

### `src/components/BuyerFeedbackManager.jsx` (801 lines)
- **State, New/Edit/Delete Handlers & Filtered Memos**: L26–L172
- **Header, KPI Cards, Search/Filter Bar & Table**: L173–L538
- **Create/Edit Feedback Modal**: L540–L801

### `src/components/NewSampleModal.jsx` (2,401 lines)
- **Manual Form States & Excel Upload States**: L35–L164
- **Date/Boolean/Trim Parsers**: L166–L273
- **31-Header Excel Parser splitting into Table A (`sample_order`) & Table B (`sample_order_detail`) + Auto-Plan Enrichment**: L275–L599
- **Drag-Drop, Template Download (`Template_Order_Sample.xlsx`), Bulk Save, Pagination**: L600–L818
- **Manual Form Submit (`handleManualSubmit`)**: L820–L1014
- **JSX UI (Tab 1 Manual Form L1129–L1433, Tab 2 Excel Preview ALL / Table A / Table B L1434–L2401)**

### `src/components/SampleDetailModal.jsx` (1,279 lines)
- **State, Sync `actualsForm`, Hold/Resume/Cancel Handlers & Variance Calc**: L44–L196
- **Header + Hold/Resume/Cancel/Delete/Scan Buttons & Tabs**: L198–L361
- **Tab 1 (`DETAILS`: Banners, Buyer Card, Attributes, Material Gate, Actual Timestamps)**: L364–L636
- **Tab 2 (`ACTUALS`: Plan vs Actual Backdate/Revision Editor)**: L638–L948
- **Tab 3 (`PRINT_TAG`: Printable Industrial Thermal Tag + 1D/2D Barcode)**: L950–L1001
- **Tab 4 (`SCAN_LOGS`: Audit Trail)**: L1003–L1076
- **Popups (Hold L1078–L1143, Resume L1145–L1209, Cancel L1211–L1276)**

### `src/components/MasterDataManager.jsx` (2,158 lines)
- 7 Master sub-tabs + CRUD modals:
  - State & Filters: L26–L186
  - Modal Open & Submit Handlers: L188–L524
  - Header & Sub-tab Switcher: L527–L750
  - Views: Buyers (L752), Sample Types (L834), Sizes (L910), Product Items (L1002), Operators (L1150), Defect Areas (L1272), Defect Types (L1362)
  - Form Modals: Buyer (L1467), Sample Type (L1555), Size (L1634), Product Item (L1732), Operator (L1825), Defect Area (L1983), Defect Type (L2062)

### Smaller Self-Contained Components
- `src/components/MaterialReadinessGate.jsx` (227 lines): 4-pillar toggle checklist (Pola CAD, Marker Cut, Kain Fabric, Trims).
- `src/components/QcInspectionSuite.jsx` (~668 lines): QC form, Actual Measurement Photo/PDF upload (capped at 3.2 MB for Vercel), Defect logger using `defectAreas`/`defectTypes` masters, Verdict (`PASS` / `PASS_WITH_MINOR_TOUCHUP` auto-completes order).
- `src/components/OperatorWorkforce.jsx` (436 lines): Operator cards, shift 480-min capacity bar, availability toggle, CRUD modal.
- `src/components/ScannerModal.jsx` (446 lines): Webcam + Physical Barcode Gun wedge input, operator badge scan (`OP-*`), backdate support, Material Gate validation before `CUTTING`.
- `src/components/HolidayManagerModal.jsx` (239 lines): Factory & national holiday manager + Indonesian holiday seed.

---

## 3. Core Utilities & Business Logic

- **`src/utils/workingDays.js` (817 lines)** *(imported by both Frontend and Backend)*:
  - `cleanPlanDateStr`, `parseDate`, `formatDateKey`, `formatShortDateWithDay` (L6–L47, L773–L780)
  - `isOperatorAvailable`, `getAvailableOperatorsCount`, `getEffectiveOperatorCapacity` (L52–L75)
  - `isSamplePendingSubmit`: checks `actual_submit`, `actual_complete`, and `status !== COMPLETED && status !== CANCELLED` (L80–L102)
  - `isWorkingDay`, `getNextWorkingDay`, `addWorkingDays`, `subtractWorkingDays`, `countWorkingDays` (L107–L214)
  - `calculateSampleSchedule`: Material=H, Pattern+Cutting=H+1, Sewing Start=H+2 (or manual `setting_start_date` / `overrideSewingStartDate`), Sewing Duration=4 days default (1 op) or `ceil(qty/(ops*prod))` custom, Washing=+1 send / +2 receive (3-day cycle), Delivery=+1 after finish/washing (L304–L417)
  - `calculateFleetSampleSchedules`: 3-phase capacity scheduler (L431–L560)
  - `applyScheduleToSampleObject`, `enrichNewSampleWithAutoPlan`, `enrichBulkSamplesWithAutoPlan`, `calculateDailyOperatorLoad` (L565–L722)
- **`src/utils/simulationEngine.js` (377 lines)**:
  - `getNormalLeadTimeDueDate` (7 working days Non-Wash, 10 working days Wash) (L25–L30)
  - `calculateRequiredSewingOperatorsForDueDate` (L40–L121)
  - `runUrgentOrderSimulation` (L131–L377)

---

## 4. Database Schema Map (16 Tables in `supabase/schema.sql`)

| Table | Primary Key | Key Foreign Keys / Relations | Route File |
|---|---|---|---|
| `buyers` | `id` | Referenced by `sample_orders.buyer_id` | `server/routes/buyers.js` |
| `sample_types` | `id` | `type_code` (UNIQUE) | `server/routes/sampleTypes.js` |
| `sizes` | `id` | `size_name` (UNIQUE) | `server/routes/sizes.js` |
| `product_items` | `id` | `item_code` (UNIQUE) | `server/routes/productItems.js` |
| `company_holidays` | `id` | `holiday_date` (UNIQUE) | `server/routes/holidays.js` |
| `master_defect_areas` | `id` | `area_name` (UNIQUE) | `server/routes/defectAreas.js` |
| `master_defect_types` | `id` | `defect_name` (UNIQUE) | `server/routes/defectTypes.js` |
| `operators` | `id` | `operator_id` (UNIQUE), `specialties` (JSONB) | `server/routes/operators.js` |
| `sample_orders` | `sample_id` | `buyer_id -> buyers(id)` (Header Table A) | `server/routes/sampleOrders.js` |
| `sample_order_details` | `id` (SERIAL) | `sample_id -> sample_orders(sample_id)` UNIQUE CASCADE (Table B: tracking, planning, hold/cancel) | `server/routes/sampleOrders.js` |
| `pre_production_orders` | `id` | Logical match by `style_number` to `sample_orders.style` | `server/routes/preProduction.js` |
| `qc_inspections` | `inspection_id` | `sample_id -> sample_orders(sample_id)` CASCADE | `server/routes/qc.js` |
| `qc_defects` | `defect_id` | `inspection_id -> qc_inspections(inspection_id)` CASCADE | `server/routes/qc.js` |
| `qc_measurement_issues` | `issue_id` | `inspection_id -> qc_inspections(inspection_id)` CASCADE | `server/routes/qc.js` |
| `buyer_feedbacks` | `feedback_id` | `sample_id -> sample_orders(sample_id)` CASCADE | `server/routes/buyerFeedbacks.js` |
| `scan_logs` | `scan_id` | `sample_id -> sample_orders(sample_id)` CASCADE | `server/routes/scan.js`, `scanLogs.js`, `sampleOrders.js` |

> **Security**: All 16 tables in `supabase/schema.sql` have Row Level Security (RLS) enabled (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) with policy restricted to `authenticated`. The Vercel backend connects directly via `DATABASE_URL` (`pg.Pool`) and enforces Supabase Auth JWT via `requireSupabaseAuth` in `server/middleware/security.js`.

---

## 5. REST API Endpoints (`server/app.js` & `api/index.js`)

All `/api/*` routes except `GET /api/health` require `Authorization: Bearer <supabase_access_token>` when `SUPABASE_URL` + `SUPABASE_ANON_KEY` are configured (`REQUIRE_AUTH !== 'false'`).

- `GET /api/health` — Backend status, DB dialect (`postgres`/`mysql`), `database_connected`, `auth_required`
- **Sample Orders (`server/routes/sampleOrders.js`)**:
  - `GET /api/sample-orders` (auto-syncs active fleet schedules before returning joined Table A + B)
  - `GET /api/sample-orders/:id` (joined detail + `scan_logs` + `qc_inspections`)
  - `POST /api/sample-orders` (single create + auto-plan + initial `scan_logs`)
  - `POST /api/sample-orders/bulk` (Excel batch upsert into `sample_orders` + `sample_order_details`)
  - `PUT /api/sample-orders/:id/hold` | `PUT /api/sample-orders/:id/resume` | `PUT /api/sample-orders/:id/cancel`
  - `PUT /api/sample-orders/:id/stage` (updates stage, milestone timestamp, material auto-completion, `scan_logs`)
  - `PUT /api/sample-orders/:id/materials` | `PUT /api/sample-orders/:id/planning` | `PUT /api/sample-orders/:id/actuals`
  - `POST /api/sample-orders/sync-forecast-pcd`
  - `DELETE /api/sample-orders/:id`
- **Scanner & Logs**:
  - `POST /api/scan` (`server/routes/scan.js`) — Validates fabric before `CUTTING`, advances stage, marks operator busy, writes `scan_logs`
  - `GET /api/scan-logs` (`server/routes/scanLogs.js`)
- **QC**:
  - `GET /api/qc/inspections` & `POST /api/qc/inspections` (`server/routes/qc.js`) — Saves inspection, file Data URL (<=20MB local / <=3.2MB Vercel), defects, measurements; auto-completes on `PASS` / `PASS_WITH_MINOR_TOUCHUP`
- **Pre-Production & Feedback**:
  - `GET /api/pre-production`, `POST /api/pre-production`, `POST /api/pre-production/bulk` (lock key upsert), `PUT /api/pre-production/:id`, `DELETE /api/pre-production/:id`, `DELETE /api/pre-production` (`server/routes/preProduction.js`)
  - `GET /api/buyer-feedbacks`, `GET /api/buyer-feedbacks/:id`, `POST /api/buyer-feedbacks`, `PUT /api/buyer-feedbacks/:id`, `DELETE /api/buyer-feedbacks/:id` (`server/routes/buyerFeedbacks.js`)
- **Master Data CRUD + Seed**:
  - `/api/buyers` (`GET`, `POST`, `PUT /:id`, `DELETE /:id`, `POST /seed-default`)
  - `/api/sample-types` (`GET`, `POST`, `PUT /:id`, `DELETE /:id`, `POST /seed-default`)
  - `/api/sizes` (`GET`, `POST`, `PUT /:id`, `DELETE /:id`, `POST /seed-defaults`)
  - `/api/product-items` (`GET`, `POST`, `PUT /:id`, `DELETE /:id`, `POST /seed`)
  - `/api/operators` (`GET`, `POST`, `PUT /:id`, `DELETE /:id`, `PUT /:id/availability`, `POST /seed`)
  - `/api/holidays` (`GET`, `POST`, `DELETE /:id`, `POST /seed`)
  - `/api/defect-areas` (`GET`, `POST`, `PUT /:id`, `DELETE /:id`, `POST /seed-default`)
  - `/api/defect-types` (`GET`, `POST`, `PUT /:id`, `DELETE /:id`, `POST /seed-default`)

---

## 6. Styling Sections (`src/index.css`, 1,820 lines)

- `:root` Dark Theme & `[data-theme="light"]` CSS Variables: L6–L80
- App Shell, Sidebar, Topbar, KPI Grid: L120–L500
- Kanban Board & Sample Cards: L500–L899
- Scanner Modal, Buttons, Form Controls, Timeline Table: L900–L1322
- Operator Cards & QC Suite & Thermal Print Tag: L1323–L1545
- Gantt Chart Sticky Header / Left Frozen Column / Footer / Day Cells: L1547–L1820

---

## 7. Known Gotchas & Legacy Artifacts

1. **`schema.sql` at root is outdated** (early 8-table Postgres draft). Always use `supabase/schema.sql` for Supabase and `schema_mysql.sql` for local MySQL.
2. **`backup mysql/`** holds local MariaDB binary files (`ibdata1` ~80MB) and is excluded by `.gitignore`. Never commit it to GitHub.
3. **Excel Template Header Mappings**:
   - Sample Order bulk Excel uses 33 Actual-only columns in `NewSampleModal.jsx` (`handleDownloadTemplate`) — all 5 manual `* Plan` columns were removed so `workingDays.js` / `POST /api/sample-orders/bulk` computes 100% of Plan dates from the leadtime formula; supports `replaceExisting` ("Replace All") and chunked multi-row batch SQL inserts.
   - Pre-Production bulk Excel uses smart fuzzy mapping in `PreProductionFollowUp.jsx` (`REQUIRED_COLUMNS_CONFIG` L46).
4. **QC File Uploads on Vercel**: Stored as Base64 Data URLs in `qc_inspections.actual_measurement_file_url`. Vercel enforces a 4.5 MB serverless request limit, so `QcInspectionSuite.jsx` validates `<= 3.2 MB`. If larger attachments are needed later, migrate uploads to Supabase Storage bucket.
5. **Recommended Future Modularization** (if editing large views): `PreProductionFollowUp.jsx` (3,739 lines) and `NewSampleModal.jsx` (2,401 lines) can be split into sub-components cleanly without altering `App.jsx` props.
