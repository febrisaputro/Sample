import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import { testConnection, DB_DIALECT } from './db.js';
import sampleOrdersRouter from './routes/sampleOrders.js';
import scanRouter from './routes/scan.js';
import operatorsRouter from './routes/operators.js';
import buyersRouter from './routes/buyers.js';
import qcRouter from './routes/qc.js';
import scanLogsRouter from './routes/scanLogs.js';
import sampleTypesRouter from './routes/sampleTypes.js';
import sizesRouter from './routes/sizes.js';
import productItemsRouter from './routes/productItems.js';
import holidaysRouter from './routes/holidays.js';
import defectAreasRouter from './routes/defectAreas.js';
import defectTypesRouter from './routes/defectTypes.js';
import preProductionRouter from './routes/preProduction.js';
import buyerFeedbacksRouter from './routes/buyerFeedbacks.js';

import {
  securityHeaders,
  sanitizeInput,
  localNetworkCors,
  requireSupabaseAuth,
  isAuthEnforced,
  safeErrorResponse
} from './middleware/security.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();

// 1. Sembunyikan informasi server (Cegah fingerprinting)
app.disable('x-powered-by');

// 2. Proteksi Header Keamanan
app.use(securityHeaders);

// 3. CORS untuk Lokal/LAN + Domain Vercel / ALLOWED_ORIGINS
app.use(localNetworkCors);

// 4. Parser payload JSON
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ limit: '25mb', extended: true }));

// 5. Sanitasi Input (Null byte cleaning)
app.use(sanitizeInput);

// Health Check (Publik, tanpa membocorkan credential)
app.get('/api/health', async (req, res) => {
  const isDbOk = await testConnection();
  res.json({
    status: 'online',
    service: `SRMS Backend API (${DB_DIALECT === 'postgres' ? 'Supabase PostgreSQL' : 'MySQL'})`,
    dialect: DB_DIALECT,
    database_connected: isDbOk,
    auth_required: isAuthEnforced(),
    timestamp: new Date().toISOString()
  });
});

// 6. Proteksi Auth Supabase JWT untuk seluruh route data /api/*
app.use('/api', requireSupabaseAuth);

// Mount Routes
app.use('/api/sample-orders', sampleOrdersRouter);
app.use('/api/scan', scanRouter);
app.use('/api/operators', operatorsRouter);
app.use('/api/buyers', buyersRouter);
app.use('/api/sample-types', sampleTypesRouter);
app.use('/api/sizes', sizesRouter);
app.use('/api/product-items', productItemsRouter);
app.use('/api/holidays', holidaysRouter);
app.use('/api/defect-areas', defectAreasRouter);
app.use('/api/defect-types', defectTypesRouter);
app.use('/api/qc', qcRouter);
app.use('/api/scan-logs', scanLogsRouter);
app.use('/api/pre-production', preProductionRouter);
app.use('/api/buyer-feedbacks', buyerFeedbacksRouter);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route ${req.method} ${req.originalUrl} not found` });
});

// Safe Error Handler
app.use(safeErrorResponse);

export default app;
