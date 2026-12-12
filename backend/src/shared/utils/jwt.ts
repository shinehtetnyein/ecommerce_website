import crypto from 'node:crypto';
import type { AdminRole, UserRole } from '../constants/permissions.js';
import { JWT_SECRET, JWT_TTL_SECONDS } from '../../config/env.js';

export interface AuthTokenPayload {
  sub: number;
  type: 'user' | 'admin';
  email: string;
  role: UserRole | AdminRole;
  tv: number;
  iat: number;
  exp: number;
}

function encodeBase64Url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function decodeBase64Url(input: string): Buffer {
  return Buffer.from(input, 'base64url');
}

function createHmacSignature(unsignedToken: string): string {
  return crypto.createHmac('sha256', JWT_SECRET).update(unsignedToken).digest('base64url');
}

export function signAuthJwt(
  claims: Omit<AuthTokenPayload, 'iat' | 'exp'>,
  ttlSeconds = JWT_TTL_SECONDS
): string {
  const now = Math.floor(Date.now() / 1000);
  const header = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = encodeBase64Url(
    JSON.stringify({
      ...claims,
      iat: now,
      exp: now + ttlSeconds,
    })
  );
  const signingInput = `${header}.${payload}`;
  const signature = createHmacSignature(signingInput);
  return `${signingInput}.${signature}`;
}

export function verifyAuthJwt(token: string): AuthTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerPart, payloadPart, signaturePart] = parts;
  if (!headerPart || !payloadPart || !signaturePart) return null;

  const expectedSig = createHmacSignature(`${headerPart}.${payloadPart}`);
  const actualBuf = Buffer.from(signaturePart);
  const expectedBuf = Buffer.from(expectedSig);
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const header = JSON.parse(decodeBase64Url(headerPart).toString('utf8')) as {
      alg?: string;
      typ?: string;
    };
    if (header.alg !== 'HS256' || header.typ !== 'JWT') {
      return null;
    }

    const payload = JSON.parse(decodeBase64Url(payloadPart).toString('utf8')) as Partial<
      AuthTokenPayload
    >;
    if (
      typeof payload.sub !== 'number' ||
      !Number.isInteger(payload.sub) ||
      (payload.type !== 'user' && payload.type !== 'admin') ||
      typeof payload.email !== 'string' ||
      typeof payload.role !== 'string' ||
      typeof payload.tv !== 'number' ||
      typeof payload.iat !== 'number' ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp <= now) {
      return null;
    }

    return payload as AuthTokenPayload;
  } catch {
    return null;
  }
}
