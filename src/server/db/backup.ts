import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RowDataPacket } from 'mysql2/promise';
import { BACKUP_DIR, DB_CONFIG } from '../config/env.js';
import { closePool, getPool, queryRows, runInTransaction, toMySqlDatetime } from './client.js';
import { runMigrations } from './migrate.js';

interface BackupPayload {
  version: number;
  createdAt: string;
  database: string;
  tables: Record<string, Array<Record<string, unknown>>>;
}

const ORDERED_TABLES = [
  'schema_migrations',
  'users',
  'user_addresses',
  'admins',
  'products',
  'product_gallery',
  'product_variants',
  'product_reviews',
  'promo_codes',
  'cart_items',
  'wishlist_items',
  'orders',
  'order_items',
  'support_messages',
  'auth_tokens',
  'idempotency_keys',
  'sessions',
] as const;

const DATETIME_COLUMN_HINTS = new Set([
  'created_at',
  'updated_at',
  'deleted_at',
  'applied_at',
  'email_verified_at',
  'locked_until',
  'last_login_at',
  'expires_at',
  'used_at',
]);

function normalizeValueForBackup(value: unknown): unknown {
  if (value instanceof Date) {
    return toMySqlDatetime(value);
  }
  return value;
}

function normalizeValueForRestore(column: string, value: unknown): unknown {
  if (typeof value === 'string' && DATETIME_COLUMN_HINTS.has(column)) {
    if (value.includes('T')) {
      return toMySqlDatetime(new Date(value));
    }
  }
  return value;
}

export async function createBackup(label = ''): Promise<string> {
  await runMigrations();
  await fs.mkdir(BACKUP_DIR, { recursive: true });

  const tableRows = await queryRows<{ tableName: string } & RowDataPacket>(
    `SELECT table_name AS tableName
     FROM information_schema.tables
     WHERE table_schema = ? AND table_type = 'BASE TABLE'`,
    [DB_CONFIG.database]
  );
  const existing = new Set(tableRows.map((r) => r.tableName));
  const tablesToDump = ORDERED_TABLES.filter((name) => existing.has(name));

  const tables: Record<string, Array<Record<string, unknown>>> = {};
  for (const tableName of tablesToDump) {
    const rows = await queryRows<RowDataPacket>(`SELECT * FROM \`${tableName}\``);
    tables[tableName] = rows.map((row) => {
      const normalized: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(row)) {
        normalized[k] = normalizeValueForBackup(v);
      }
      return normalized;
    });
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const suffix = label ? `-${label.replace(/[^a-zA-Z0-9_-]/g, '')}` : '';
  const filePath = path.join(BACKUP_DIR, `backup-${stamp}${suffix}.json`);
  const tmpPath = `${filePath}.tmp`;

  const payload: BackupPayload = {
    version: 1,
    createdAt: new Date().toISOString(),
    database: DB_CONFIG.database,
    tables,
  };

  await fs.writeFile(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
  await fs.rename(tmpPath, filePath);
  return filePath;
}

export async function restoreBackup(inputPath: string): Promise<{ tablesRestored: number; rowsRestored: number }> {
  await runMigrations();

  let resolvedPath = path.isAbsolute(inputPath)
    ? inputPath
    : path.resolve(process.cwd(), inputPath);
  try {
    await fs.access(resolvedPath);
  } catch {
    resolvedPath = path.resolve(BACKUP_DIR, inputPath);
  }

  const raw = await fs.readFile(resolvedPath, 'utf8');
  const parsed = JSON.parse(raw) as BackupPayload;
  if (!parsed || typeof parsed.tables !== 'object') {
    throw new Error('Invalid backup file format.');
  }

  const tableNames = Object.keys(parsed.tables);
  const pool = getPool();
  const conn = await pool.getConnection();
  let rowsRestored = 0;

  try {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.beginTransaction();

    for (const table of [...tableNames].reverse()) {
      await conn.query(`DELETE FROM \`${table}\``);
    }

    for (const table of tableNames) {
      const rows = parsed.tables[table] || [];
      if (rows.length === 0) continue;

      const columns = Object.keys(rows[0]);
      const escapedCols = columns.map((c) => `\`${c}\``).join(', ');
      const rowPlaceholders = `(${columns.map(() => '?').join(', ')})`;

      const chunkSize = 100;
      for (let i = 0; i < rows.length; i += chunkSize) {
        const batch = rows.slice(i, i + chunkSize);
        const values: unknown[] = [];
        const allPlaceholders = batch
          .map((row) => {
            for (const col of columns) {
              values.push(normalizeValueForRestore(col, row[col]));
            }
            return rowPlaceholders;
          })
          .join(', ');

        await conn.query(
          `INSERT INTO \`${table}\` (${escapedCols}) VALUES ${allPlaceholders}`,
          values
        );
        rowsRestored += batch.length;
      }
    }

    await conn.commit();
    return { tablesRestored: tableNames.length, rowsRestored };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    await conn.query('SET FOREIGN_KEY_CHECKS = 1').catch(() => undefined);
    conn.release();
  }
}

export async function listBackups(): Promise<Array<{ file: string; sizeBytes: number }>> {
  try {
    const entries = await fs.readdir(BACKUP_DIR, { withFileTypes: true });
    const files = entries.filter((e) => e.isFile() && e.name.endsWith('.json'));
    const stats = await Promise.all(
      files.map(async (f) => {
        const stat = await fs.stat(path.join(BACKUP_DIR, f.name));
        return { file: f.name, sizeBytes: stat.size };
      })
    );
    return stats.sort((a, b) => b.file.localeCompare(a.file));
  } catch {
    return [];
  }
}

async function runCli(): Promise<void> {
  const [command = 'backup', target] = process.argv.slice(2);
  try {
    if (command === 'list') {
      const files = await listBackups();
      if (files.length === 0) {
        console.log(`No backups found in ${BACKUP_DIR}.`);
        return;
      }
      console.table(files);
      return;
    }

    if (command === 'restore') {
      if (!target) {
        console.error('Usage: npm run db:restore -- <backup-filename.json>');
        process.exitCode = 1;
        return;
      }
      const res = await restoreBackup(target);
      console.log(
        `Restored ${res.rowsRestored} row(s) across ${res.tablesRestored} tables from ${target}.`
      );
      return;
    }

    const file = await createBackup(target || '');
    console.log(`MySQL backup created: ${file}`);
  } finally {
    await closePool();
  }
}

const isEntryPoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isEntryPoint) {
  runCli().catch(async (err) => {
    console.error('Database backup/restore error:', err);
    await closePool();
    process.exit(1);
  });
}
