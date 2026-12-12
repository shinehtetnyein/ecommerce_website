import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BACKEND_ROOT = path.resolve(__dirname, '..', '..');
export const REPO_ROOT = path.resolve(BACKEND_ROOT, '..');

function loadEnvFiles(): void {
  if (typeof process.loadEnvFile !== 'function') return;
  const candidates = [
    path.join(BACKEND_ROOT, '.env'),
    path.join(REPO_ROOT, '.env'),
  ];
  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      process.loadEnvFile(envPath);
      break;
    }
  }
}

loadEnvFiles();

function parseBooleanEnv(value: string | undefined, defaultValue = false): boolean {
  if (value === undefined) return defaultValue;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  return defaultValue;
}

function parseSameSiteEnv(isProduction: boolean, hasCorsOrigins: boolean): 'lax' | 'strict' | 'none' {
  const raw = process.env.COOKIE_SAME_SITE?.trim().toLowerCase();
  if (raw === 'lax' || raw === 'strict' || raw === 'none') {
    return raw;
  }
  return isProduction && hasCorsOrigins ? 'none' : 'lax';
}

function resolveSslCaPath(): string | undefined {
  const rawCa = process.env.DB_SSL_CA?.trim();
  if (!rawCa) return undefined;
  if (rawCa.includes('BEGIN CERTIFICATE')) {
    const tmpCaPath = path.join(os.tmpdir(), 'ecommerce-db-ca.pem');
    fs.writeFileSync(tmpCaPath, rawCa.replace(/\\n/g, '\n'), 'utf8');
    return tmpCaPath;
  }
  if (fs.existsSync(rawCa)) {
    return rawCa;
  }
  return undefined;
}

const rawDbName = (process.env.DB_NAME || 'ecommerce_website').trim();
if (!/^[a-zA-Z0-9_-]+$/.test(rawDbName)) {
  throw new Error('DB_NAME must contain only letters, numbers, underscores, and hyphens.');
}

const dbHost = process.env.DB_HOST || '127.0.0.1';
const dbPort = Number(process.env.DB_PORT || 3306);
const dbUser = process.env.DB_USER || 'root';
const dbPassword = process.env.DB_PASSWORD ?? '';
const dbSslEnabled = parseBooleanEnv(process.env.DB_SSL, false);
const dbSslRejectUnauthorized = parseBooleanEnv(process.env.DB_SSL_REJECT_UNAUTHORIZED, true);

function buildDatabaseUrl(): string {
  const explicit = process.env.DATABASE_URL?.trim();
  if (explicit) {
    return explicit;
  }

  const encodedUser = encodeURIComponent(dbUser);
  const authPart = dbPassword
    ? `${encodedUser}:${encodeURIComponent(dbPassword)}`
    : encodedUser;

  const params = new URLSearchParams();
  if (dbSslEnabled) {
    params.set('sslaccept', dbSslRejectUnauthorized ? 'strict' : 'accept_invalid_certs');
    const caPath = resolveSslCaPath();
    if (caPath) {
      params.set('sslcert', caPath);
    }
  }

  const query = params.toString();
  return `mysql://${authPart}@${dbHost}:${dbPort}/${rawDbName}${query ? `?${query}` : ''}`;
}

export const DATABASE_URL = buildDatabaseUrl();
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = DATABASE_URL;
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

export const DB_CONFIG = {
  host: dbHost,
  port: dbPort,
  user: dbUser,
  password: dbPassword,
  database: rawDbName,
  ssl: dbSslEnabled,
  url: DATABASE_URL,
};

export const FRONTEND_DIR = path.join(REPO_ROOT, 'frontend');
export const PUBLIC_DIR = path.join(FRONTEND_DIR, 'public');
export const UPLOAD_DIR = path.join(PUBLIC_DIR, 'images', 'img', 'dell');
export const DIST_DIR = path.join(FRONTEND_DIR, 'dist');
export const BACKUP_DIR = path.join(REPO_ROOT, 'backups');
