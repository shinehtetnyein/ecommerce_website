import { AsyncLocalStorage } from 'node:async_hooks';
import mysql, {
  type Pool,
  type PoolConnection,
  type ResultSetHeader,
  type RowDataPacket,
} from 'mysql2/promise';
import { DB_CONFIG, DB_SKIP_CREATE } from '../config/env.js';

let pool: Pool | null = null;
const txStorage = new AsyncLocalStorage<PoolConnection>();

export function toMySqlDatetime(date = new Date()): string {
  return date.toISOString().slice(0, 23).replace('T', ' ');
}

export function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/** Ensures the target MySQL database exists before creating the connection pool. */
export async function ensureDatabaseExists(): Promise<void> {
  if (DB_SKIP_CREATE) {
    return;
  }

  const conn = await mysql.createConnection({
    host: DB_CONFIG.host,
    port: DB_CONFIG.port,
    user: DB_CONFIG.user,
    password: DB_CONFIG.password,
    ssl: DB_CONFIG.ssl,
    timezone: 'Z',
  });
  try {
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_CONFIG.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } catch (error) {
    // Managed MySQL providers often pre-create the database and deny CREATE DATABASE (errno 1044).
    const errno = (error as { errno?: number } | null)?.errno;
    if (errno !== 1044) {
      throw error;
    }
  } finally {
    await conn.end();
  }
}

/** Returns the singleton MySQL connection pool. */
export function getPool(): Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: DB_CONFIG.user,
      password: DB_CONFIG.password,
      database: DB_CONFIG.database,
      ssl: DB_CONFIG.ssl,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      timezone: 'Z',
      decimalNumbers: true,
    });
  }
  return pool;
}

/** Returns the active transactional connection if inside runInTransaction, otherwise the pool. */
export function getExecutor(): Pool | PoolConnection {
  return txStorage.getStore() ?? getPool();
}

export async function queryRows<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [rows] = await getExecutor().query<RowDataPacket[]>(sql, params);
  return rows as unknown as T[];
}

export async function queryOne<T>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await queryRows<T>(sql, params);
  return rows[0] ?? null;
}

export async function executeSql(
  sql: string,
  params: unknown[] = []
): Promise<ResultSetHeader> {
  const [result] = await getExecutor().query<ResultSetHeader>(sql, params);
  return result;
}

/** Closes the MySQL pool gracefully. */
export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

/** Runs an async callback inside a MySQL transaction, sharing the connection via AsyncLocalStorage. */
export async function runInTransaction<T>(fn: () => Promise<T>): Promise<T> {
  const existing = txStorage.getStore();
  if (existing) {
    return fn();
  }

  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await txStorage.run(conn, fn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
