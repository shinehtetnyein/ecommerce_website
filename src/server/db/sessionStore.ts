import session from 'express-session';
import type { SessionData } from 'express-session';
import { getPool } from './client.js';

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Persists express-session state in MySQL so sessions survive server restarts. */
export class MySQLSessionStore extends session.Store {
  private resolveExpiry(sess: SessionData): number {
    const maxAge = sess.cookie?.maxAge;
    return Date.now() + (typeof maxAge === 'number' ? maxAge : DEFAULT_TTL_MS);
  }

  get(sid: string, callback: (err: unknown, session?: SessionData | null) => void): void {
    getPool()
      .query('SELECT sess, expired_at FROM sessions WHERE sid = ?', [sid])
      .then(([rows]) => {
        const list = rows as Array<{ sess: string; expired_at: number }>;
        const row = list[0];
        if (!row) {
          callback(null, null);
          return;
        }
        if (Number(row.expired_at) <= Date.now()) {
          return getPool()
            .query('DELETE FROM sessions WHERE sid = ?', [sid])
            .then(() => callback(null, null));
        }
        callback(null, JSON.parse(row.sess) as SessionData);
      })
      .catch((err) => callback(err));
  }

  set(sid: string, sess: SessionData, callback?: (err?: unknown) => void): void {
    const payload = JSON.stringify(sess);
    const expiredAt = this.resolveExpiry(sess);
    getPool()
      .query(
        `INSERT INTO sessions (sid, sess, expired_at)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE sess = ?, expired_at = ?`,
        [sid, payload, expiredAt, payload, expiredAt]
      )
      .then(() => callback?.())
      .catch((err) => callback?.(err));
  }

  destroy(sid: string, callback?: (err?: unknown) => void): void {
    getPool()
      .query('DELETE FROM sessions WHERE sid = ?', [sid])
      .then(() => callback?.())
      .catch((err) => callback?.(err));
  }

  touch(sid: string, sess: SessionData, callback?: () => void): void {
    const expiredAt = this.resolveExpiry(sess);
    getPool()
      .query('UPDATE sessions SET expired_at = ? WHERE sid = ?', [expiredAt, sid])
      .finally(() => callback?.());
  }

  clear(callback?: (err?: unknown) => void): void {
    getPool()
      .query('DELETE FROM sessions')
      .then(() => callback?.())
      .catch((err) => callback?.(err));
  }
}
