import crypto from 'node:crypto';
import { prisma } from '../../config/database.js';
import { toIsoString } from '../../shared/utils/helpers.js';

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

    await prisma.$transaction(async (tx) => {
      await tx.authToken.updateMany({
        where: {
          subjectType: input.subjectType,
          subjectId: input.subjectId,
          purpose: input.purpose,
          usedAt: null,
        },
        data: { usedAt: now },
      });

      await tx.authToken.create({
        data: {
          subjectType: input.subjectType,
          subjectId: input.subjectId,
          purpose: input.purpose,
          tokenHash,
          expiresAt,
          usedAt: null,
          createdAt: now,
        },
      });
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
    const now = new Date();

    return prisma.$transaction(async (tx) => {
      const row = await tx.authToken.findFirst({
        where: {
          tokenHash,
          purpose,
          usedAt: null,
          expiresAt: { gt: now },
        },
      });
      if (!row) return null;

      const updated = await tx.authToken.updateMany({
        where: { id: row.id, usedAt: null },
        data: { usedAt: now },
      });
      if (updated.count === 0) return null;

      return {
        id: row.id,
        subjectType: row.subjectType as TokenSubjectType,
        subjectId: row.subjectId,
        purpose: row.purpose as AuthTokenPurpose,
        expiresAt: toIsoString(row.expiresAt),
      };
    });
  },
};
