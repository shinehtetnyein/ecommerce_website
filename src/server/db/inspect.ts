import type { RowDataPacket } from 'mysql2/promise';
import { DB_CONFIG } from '../config/env.js';
import { closePool, queryOne, queryRows } from './client.js';

interface TableRow extends RowDataPacket {
  tableName: string;
}

interface CountRow extends RowDataPacket {
  rowCount: number;
}

function truncateCell(value: unknown): unknown {
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'string' && value.length > 60) {
    return `${value.slice(0, 57)}...`;
  }
  return value;
}

function formatRows(rows: Array<Record<string, unknown>>): Array<Record<string, unknown>> {
  return rows.map((row) => {
    const formatted: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(row)) {
      formatted[key] = truncateCell(val);
    }
    return formatted;
  });
}

async function main(): Promise<void> {
  try {
    const tableRows = await queryRows<TableRow>(
      `SELECT table_name AS tableName
       FROM information_schema.tables
       WHERE table_schema = ? AND table_type = 'BASE TABLE'
       ORDER BY table_name`,
      [DB_CONFIG.database]
    );

    if (tableRows.length === 0) {
      console.error(
        `No tables found in MySQL database "${DB_CONFIG.database}" (${DB_CONFIG.host}:${DB_CONFIG.port}). Run "npm run db:seed" first.`
      );
      process.exitCode = 1;
      return;
    }

    const tableNames = tableRows.map((t) => t.tableName);
    const args = process.argv.slice(2);
    const requestedTable = args.find((a) => !a.startsWith('-'));
    const limitArg = args.find((a) => /^\d+$/.test(a) && a !== requestedTable);
    const limit = limitArg ? Math.min(Math.max(Number(limitArg), 1), 200) : 50;

    if (!requestedTable) {
      const summary = await Promise.all(
        tableNames.map(async (name) => {
          const countRow = await queryOne<CountRow>(
            `SELECT COUNT(*) AS rowCount FROM \`${name}\``
          );
          return { table: name, rows: Number(countRow?.rowCount ?? 0) };
        })
      );
      console.log(`MySQL database: ${DB_CONFIG.user}@${DB_CONFIG.host}:${DB_CONFIG.port}/${DB_CONFIG.database}`);
      console.table(summary);
      console.log('Tip: Run "npm run db:inspect -- <table>" to view rows in a specific table.');
      return;
    }

    if (!tableNames.includes(requestedTable)) {
      console.error(`Unknown table "${requestedTable}". Available tables: ${tableNames.join(', ')}`);
      process.exitCode = 1;
      return;
    }

    const rows = await queryRows<RowDataPacket>(
      `SELECT * FROM \`${requestedTable}\` LIMIT ?`,
      [limit]
    );

    console.log(`Table: ${requestedTable} (showing ${rows.length} row(s), limit ${limit})`);
    if (rows.length === 0) {
      console.log('(empty)');
      return;
    }
    console.table(formatRows(rows));
  } finally {
    await closePool();
  }
}

main().catch((error) => {
  console.error('Failed to inspect MySQL database:', error);
  process.exit(1);
});
