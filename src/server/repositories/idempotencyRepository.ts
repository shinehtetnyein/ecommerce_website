import { executeSql, queryOne, toMySqlDatetime } from '../db/client.js';

export interface StoredIdempotencyRecord {
  id: number;
  scopeKey: string;
  idemKey: string;
  requestHash: string;
  statusCode: number;
  responseJson: string;
}

export const idempotencyRepository = {
  async findValid(scopeKey: string, idemKey: string): Promise<StoredIdempotencyRecord | null> {
    const row = await queryOne<{
      id: number;
      scope_key: string;
      idem_key: string;
      request_hash: string;
      status_code: number;
      response_json: string;
    }>(
      `SELECT id, scope_key, idem_key, request_hash, status_code, response_json
       FROM idempotency_keys
       WHERE scope_key = ? AND idem_key = ? AND expires_at > ?`,
      [scopeKey, idemKey, toMySqlDatetime()]
    );
    if (!row) return null;
    return {
      id: row.id,
      scopeKey: row.scope_key,
      idemKey: row.idem_key,
      requestHash: row.request_hash,
      statusCode: Number(row.status_code),
      responseJson: row.response_json,
    };
  },

  async save(input: {
    scopeKey: string;
    idemKey: string;
    requestHash: string;
    statusCode: number;
    responseJson: string;
    ttlHours?: number;
  }): Promise<void> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + (input.ttlHours ?? 24) * 60 * 60 * 1000);
    const nowSql = toMySqlDatetime(now);
    const expiresSql = toMySqlDatetime(expiresAt);

    await executeSql(
      `INSERT INTO idempotency_keys
       (scope_key, idem_key, request_hash, status_code, response_json, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         request_hash = VALUES(request_hash),
         status_code = VALUES(status_code),
         response_json = VALUES(response_json),
         created_at = VALUES(created_at),
         expires_at = VALUES(expires_at)`,
      [
        input.scopeKey,
        input.idemKey,
        input.requestHash,
        input.statusCode,
        input.responseJson,
        nowSql,
        expiresSql,
      ]
    );
  },
};
