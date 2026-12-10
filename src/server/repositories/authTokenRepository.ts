import crypto from 'node:crypto';
import { executeSql, queryOne, runInTransaction, toIsoString, toMySqlDatetime } from '../db/client.js';

export type TokenSubjectType = 'user' | 'admin';
export type AuthTokenPurpose = 'password_reset' | 'email_verification';

export interface ValidAuthTokenRecord {
  id: number;
  subjectType: TokenSubjectType;
  subjectId: number;
  purpose: AuthTokenPurpose;
  expiresAt: string;
}

export function hashRawToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export const authTokenRepository = {
  async issueToken(input: {
    subjectType: TokenSubjectType;
    subjectId: number;
    purpose: AuthTokenPurpose;
    ttlMinutes: number;
  }): Promise<{ rawToken: string; expiresAt: string }> {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashRawToken(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + input.ttlMinutes * 60 * 1000);
    const nowSql = toMySqlDatetime(now);

    await runInTransaction(async () => {
      await executeSql(
        `UPDATE auth_tokens
         SET used_at = COALESCE(used_at, ?)
         WHERE subject_type = ? AND subject_id = ? AND purpose = ? AND used_at IS NULL`,
        [nowSql, input.subjectType, input.subjectId, input.purpose]
      );

      await executeSql(
        `INSERT INTO auth_tokens
         (subject_type, subject_id, purpose, token_hash, expires_at, used_at, created_at)
         VALUES (?, ?, ?, ?, ?, NULL, ?)`,
        [
          input.subjectType,
          input.subjectId,
          input.purpose,
          tokenHash,
          toMySqlDatetime(expiresAt),
          nowSql,
        ]
      );
    });

    return {
      rawToken,
      expiresAt: expiresAt.toISOString(),
    };
  },

  async consumeToken(
    rawToken: string,
    purpose: AuthTokenPurpose
  ): Promise<ValidAuthTokenRecord | null> {
    const tokenHash = hashRawToken(rawToken);
    const nowSql = toMySqlDatetime();

    return runInTransaction(async () => {
      const row = await queryOne<{
        id: number;
        subject_type: TokenSubjectType;
        subject_id: number;
        purpose: AuthTokenPurpose;
        expires_at: Date | string;
        used_at: Date | string | null;
      }>(
        `SELECT id, subject_type, subject_id, purpose, expires_at, used_at
         FROM auth_tokens
         WHERE token_hash = ? AND purpose = ? AND used_at IS NULL AND expires_at > ?
         FOR UPDATE`,
        [tokenHash, purpose, nowSql]
      );

      if (!row) return null;

      await executeSql('UPDATE auth_tokens SET used_at = ? WHERE id = ?', [nowSql, row.id]);

      return {
        id: row.id,
        subjectType: row.subject_type,
        subjectId: row.subject_id,
        purpose: row.purpose,
        expiresAt: toIsoString(row.expires_at),
      };
    });
  },
};
