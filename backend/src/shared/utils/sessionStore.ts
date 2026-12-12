import session from 'express-session';
import type { SessionData } from 'express-session';
import { prisma } from '../../config/database.js';

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Persists express-session state in MySQL/TiDB via Prisma so sessions survive restarts. */
export class PrismaSessionStore extends session.Store {
  private resolveExpiry(sess: SessionData): number {
    const maxAge = sess.cookie?.maxAge;
    return Date.now() + (typeof maxAge === 'number' ? maxAge : DEFAULT_TTL_MS);
  }

  get(sid: string, callback: (err: unknown, session?: SessionData | null) => void): void {
    prisma.session
      .findUnique({ where: { sid } })
      .then((row) => {
        if (!row) {
          callback(null, null);
          return;
        }
        if (Number(row.expiredAt) <= Date.now()) {
          return prisma.session
            .delete({ where: { sid } })
            .catch(() => undefined)
            .then(() => callback(null, null));
        }
        callback(null, JSON.parse(row.sess) as SessionData);
      })
      .catch((err) => callback(err));
  }

  set(sid: string, sess: SessionData, callback?: (err?: unknown) => void): void {
    const payload = JSON.stringify(sess);
    const expiredAt = BigInt(this.resolveExpiry(sess));
    prisma.session
      .upsert({
        where: { sid },
        create: { sid, sess: payload, expiredAt },
        update: { sess: payload, expiredAt },
      })
      .then(() => callback?.())
      .catch((err) => callback?.(err));
  }

  destroy(sid: string, callback?: (err?: unknown) => void): void {
    prisma.session
      .deleteMany({ where: { sid } })
      .then(() => callback?.())
      .catch((err) => callback?.(err));
  }

  touch(sid: string, sess: SessionData, callback?: () => void): void {
    const expiredAt = BigInt(this.resolveExpiry(sess));
    prisma.session
      .updateMany({ where: { sid }, data: { expiredAt } })
      .finally(() => callback?.());
  }

  clear(callback?: (err?: unknown) => void): void {
    prisma.session
      .deleteMany()
      .then(() => callback?.())
      .catch((err) => callback?.(err));
  }
}
