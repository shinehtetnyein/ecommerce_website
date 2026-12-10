import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { SslOptions } from 'mysql2';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');

const envPath = path.join(ROOT_DIR, '.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

function parseBooleanEnv(value: string | undefined, defaultValue = false): boolean {
  if (value === undefined) return defaultValue;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  return defaultValue;
}

function buildDbSslConfig(): SslOptions | undefined {
  const rawSsl = process.env.DB_SSL?.trim().toLowerCase();
  if (!rawSsl || rawSsl === 'false' || rawSsl === '0' || rawSsl === 'disable') {
    return undefined;
  }

  const ssl: SslOptions = {
    rejectUnauthorized: parseBooleanEnv(process.env.DB_SSL_REJECT_UNAUTHORIZED, true),
  };

  const rawCa = process.env.DB_SSL_CA?.trim();
  if (rawCa) {
    if (rawCa.includes('BEGIN CERTIFICATE')) {
      ssl.ca = rawCa.replace(/\\n/g, '\n');
    } else if (fs.existsSync(rawCa)) {
      ssl.ca = fs.readFileSync(rawCa, 'utf8');
    }
  }

  return ssl;
}

function parseSameSiteEnv(isProduction: boolean, hasCorsOrigins: boolean): 'lax' | 'strict' | 'none' {
  const raw = process.env.COOKIE_SAME_SITE?.trim().toLowerCase();
  if (raw === 'lax' || raw === 'strict' || raw === 'none') {
    return raw;
  }
  return isProduction && hasCorsOrigins ? 'none' : 'lax';
}

export const NODE_ENV = process.env.NODE_ENV || 'development';
export const IS_PRODUCTION = NODE_ENV === 'production';
export const PORT = Number(process.env.PORT || 3000);

export const CORS_ORIGINS = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

export const COOKIE_SAME_SITE = parseSameSiteEnv(IS_PRODUCTION, CORS_ORIGINS.length > 0);
export const COOKIE_SECURE =
  process.env.COOKIE_SECURE !== undefined
    ? parseBooleanEnv(process.env.COOKIE_SECURE)
    : COOKIE_SAME_SITE === 'none';

export const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  (IS_PRODUCTION
    ? crypto.randomBytes(32).toString('hex')
    : 'vanguard-atelier-dev-session-secret');

export const JWT_SECRET =
  process.env.JWT_SECRET ||
  process.env.SESSION_SECRET ||
  (IS_PRODUCTION
    ? crypto.randomBytes(32).toString('hex')
    : 'vanguard-atelier-dev-jwt-secret');

export const JWT_TTL_SECONDS = Number(process.env.JWT_TTL_SECONDS || 7 * 24 * 60 * 60);

const rawDbName = (process.env.DB_NAME || 'ecommerce_website').trim();
if (!/^[a-zA-Z0-9_-]+$/.test(rawDbName)) {
  throw new Error('DB_NAME must contain only letters, numbers, underscores, and hyphens.');
}

export const DB_SKIP_CREATE = parseBooleanEnv(process.env.DB_SKIP_CREATE, false);

export const DB_CONFIG = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: rawDbName,
  ssl: buildDbSslConfig(),
};

export const UPLOAD_DIR = path.join(ROOT_DIR, 'public', 'images', 'img', 'dell');
export const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
export const DIST_DIR = path.join(ROOT_DIR, 'dist');
export const BACKUP_DIR = path.join(ROOT_DIR, 'backups');
