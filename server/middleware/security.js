import { createClient } from '@supabase/supabase-js';

/**
 * SRMS Security Middleware & Proteksi Keamanan Publik / Lokal
 *
 * 1. Security Headers (XSS, Clickjacking, MIME-Sniffing, CSP)
 * 2. Sanitasi Input & Null Byte Cleaning
 * 3. Validasi Payload Upload (Foto / PDF)
 * 4. CORS Dinamis (Localhost/LAN + Origin Vercel / ALLOWED_ORIGINS)
 * 5. Verifikasi JWT Supabase Auth untuk endpoint API di internet publik
 * 6. Safe Error Sanitizer
 */

const ALLOWED_DATA_URL_MIMES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf'
];

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;

let supabaseAuthClient = null;
function getSupabaseAuthClient() {
  if (supabaseAuthClient) return supabaseAuthClient;
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  supabaseAuthClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  return supabaseAuthClient;
}

export function isAuthEnforced() {
  if (String(process.env.REQUIRE_AUTH || '').toLowerCase() === 'false') {
    return false;
  }
  if (String(process.env.REQUIRE_AUTH || '').toLowerCase() === 'true') {
    return Boolean(getSupabaseAuthClient());
  }
  // Default: wajib login otomatis aktif jika Supabase Auth sudah dikonfigurasi
  return Boolean(getSupabaseAuthClient());
}

/**
 * 1. Middleware Security Headers
 */
export function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  let supabaseHost = '';
  try {
    if (supabaseUrl) supabaseHost = new URL(supabaseUrl).origin;
  } catch {
    supabaseHost = '';
  }

  const connectSrc = [
    "'self'",
    'http://localhost:*',
    'http://127.0.0.1:*',
    'ws://localhost:*',
    'ws://127.0.0.1:*',
    'https://*.supabase.co',
    'wss://*.supabase.co',
    supabaseHost
  ]
    .filter(Boolean)
    .join(' ');

  res.setHeader(
    'Content-Security-Policy',
    `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.supabase.co; font-src 'self' data:; connect-src ${connectSrc}; media-src 'self' blob:; object-src 'none'; base-uri 'self';`
  );

  res.removeHeader('X-Powered-By');
  next();
}

/**
 * 2. Middleware Sanitasi Input & Null Byte Cleaning
 */
function deepSanitize(target) {
  if (typeof target === 'string') {
    return target.replace(/\0/g, '');
  }
  if (Array.isArray(target)) {
    return target.map(deepSanitize);
  }
  if (target !== null && typeof target === 'object') {
    const cleaned = {};
    for (const [key, val] of Object.entries(target)) {
      const safeKey = key.replace(/\0/g, '');
      cleaned[safeKey] = deepSanitize(val);
    }
    return cleaned;
  }
  return target;
}

export function sanitizeInput(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    try {
      req.body = deepSanitize(req.body);
    } catch {
      for (const key of Object.keys(req.body)) {
        req.body[key] = deepSanitize(req.body[key]);
      }
    }
  }
  if (req.query && typeof req.query === 'object') {
    try {
      for (const key of Object.keys(req.query)) {
        req.query[key] = deepSanitize(req.query[key]);
      }
    } catch {
      // Ignore immutable query properties
    }
  }
  if (req.params && typeof req.params === 'object') {
    try {
      for (const key of Object.keys(req.params)) {
        req.params[key] = deepSanitize(req.params[key]);
      }
    } catch {
      // Ignore immutable params
    }
  }
  next();
}

/**
 * 3. Validator Berkas Upload (Foto / PDF)
 */
export function validateUploadPayload(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') {
    return { valid: true };
  }

  const match = dataUrl.match(/^data:([a-zA-Z0-9_\-+.]+\/[a-zA-Z0-9_\-+.]+);base64,(.+)$/);
  if (!match) {
    return {
      valid: false,
      error: 'Format berkas tidak valid. Harap unggah berkas Foto (JPG, PNG, WEBP) atau PDF resmi.'
    };
  }

  const mimeType = match[1].toLowerCase();
  const base64Data = match[2];

  if (!ALLOWED_DATA_URL_MIMES.includes(mimeType)) {
    return {
      valid: false,
      error: `Tipe berkas "${mimeType}" tidak diizinkan. Hanya menerima format Foto (JPG, PNG, WEBP) dan dokumen PDF.`
    };
  }

  const approxBytes = Math.ceil((base64Data.length * 3) / 4);
  if (approxBytes > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Ukuran berkas melebihi batas maksimal aman (${(MAX_FILE_SIZE_BYTES / (1024 * 1024)).toFixed(0)} MB).`
    };
  }

  return { valid: true, mimeType };
}

/**
 * 4. Whitelist CORS (Localhost/LAN + Production Domains dari env)
 */
export function localNetworkCors(req, res, next) {
  const origin = req.headers.origin;
  if (!origin) {
    return next();
  }

  const isLocalOrigin = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/.test(origin);

  const envOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  if (process.env.VERCEL_URL) {
    envOrigins.push(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    envOrigins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }

  const hostOrigin = req.headers.host ? `${req.headers['x-forwarded-proto'] || 'https'}://${req.headers.host}` : '';
  const isSameHost = Boolean(hostOrigin && origin === hostOrigin);
  const isAllowedConfigured = envOrigins.includes(origin);
  const isVercelPreview = Boolean(process.env.VERCEL) && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin);

  if (isLocalOrigin || isSameHost || isAllowedConfigured || isVercelPreview) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');

    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    return next();
  }

  console.warn(`[Security Alert] Origin ditolak oleh CORS: "${origin}"`);
  return res.status(403).json({
    success: false,
    error: 'Akses Ditolak: Origin domain tidak terdaftar dalam ALLOWED_ORIGINS.'
  });
}

/**
 * 5. Proteksi Autentikasi Supabase JWT untuk API Publik
 */
export async function requireSupabaseAuth(req, res, next) {
  if (req.method === 'OPTIONS') return next();
  if (!isAuthEnforced()) return next();

  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({
      success: false,
      error: 'Sesi login diperlukan. Silakan login terlebih dahulu.'
    });
  }

  const token = match[1].trim();
  const client = getSupabaseAuthClient();
  if (!client) {
    return res.status(500).json({
      success: false,
      error: 'Konfigurasi Supabase Auth di server belum lengkap.'
    });
  }

  try {
    const { data, error } = await client.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({
        success: false,
        error: 'Sesi login tidak valid atau telah kedaluwarsa. Silakan login ulang.'
      });
    }
    req.user = data.user;
    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: 'Gagal memverifikasi sesi autentikasi.'
    });
  }
}

/**
 * 6. Safe Error Sanitizer
 */
export function safeErrorResponse(err, req, res, next) {
  console.error(`[Server Internal Error] [${new Date().toISOString()}] ${req.method} ${req.originalUrl}:`, err.message);

  if (res.headersSent) {
    return next(err);
  }

  let userFriendlyMessage = 'Terjadi kendala pada pemrosesan data internal server.';

  if (err.message && err.message.includes('DATABASE_OFFLINE')) {
    userFriendlyMessage = 'Database sedang tidak terhubung.';
  } else if (err.code === 'ER_DUP_ENTRY' || err.code === '23505') {
    userFriendlyMessage = 'Data dengan ID atau kode tersebut sudah terdaftar di sistem.';
  } else if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === '23503') {
    userFriendlyMessage = 'Data referensi relasi tidak ditemukan di database.';
  }

  res.status(500).json({
    success: false,
    error: userFriendlyMessage
  });
}
