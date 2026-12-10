import {
  ensureDatabaseExists,
  executeSql,
  queryRows,
  toMySqlDatetime,
} from './client.js';
import { MIGRATIONS } from './schema.js';

function isAlreadyAppliedDdlError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const errno = (error as { errno?: number }).errno;
  // 1060 = ER_DUP_FIELDNAME, 1061 = ER_DUP_KEYNAME
  return errno === 1060 || errno === 1061;
}

/** Ensures the MySQL database exists and applies all pending schema migrations. */
export async function runMigrations(): Promise<void> {
  await ensureDatabaseExists();

  await executeSql(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INT NOT NULL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      applied_at DATETIME(3) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const appliedRows = await queryRows<{ version: number }>(
    'SELECT version FROM schema_migrations'
  );
  const applied = new Set(appliedRows.map((row) => row.version));

  for (const migration of MIGRATIONS) {
    if (applied.has(migration.version)) continue;

    for (const stmt of migration.statements) {
      try {
        await executeSql(stmt);
      } catch (error) {
        if (stmt.trim().toUpperCase().startsWith('ALTER TABLE') && isAlreadyAppliedDdlError(error)) {
          continue;
        }
        throw error;
      }
    }

    await executeSql(
      'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
      [migration.version, migration.name, toMySqlDatetime()]
    );
  }
}
