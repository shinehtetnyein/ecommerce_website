import { describe, expect, it } from 'vitest';
import { signAuthJwt, verifyAuthJwt } from '../../src/shared/utils/jwt.js';

describe('JWT utility', () => {
  it('signs and verifies a valid user token', () => {
    const token = signAuthJwt(
      {
        sub: 42,
        type: 'user',
        email: 'alex@example.com',
        role: 'customer',
        tv: 1,
      },
      300
    );

    const payload = verifyAuthJwt(token);
    expect(payload).not.toBeNull();
    expect(payload?.sub).toBe(42);
    expect(payload?.type).toBe('user');
    expect(payload?.email).toBe('alex@example.com');
    expect(payload?.tv).toBe(1);
  });

  it('rejects tampered tokens', () => {
    const token = signAuthJwt({
      sub: 1,
      type: 'admin',
      email: 'shine@gmail.com',
      role: 'super_admin',
      tv: 1,
    });
    const tampered = `${token.slice(0, -2)}xx`;
    expect(verifyAuthJwt(tampered)).toBeNull();
  });

  it('rejects expired tokens', () => {
    const token = signAuthJwt(
      {
        sub: 1,
        type: 'user',
        email: 'expired@example.com',
        role: 'customer',
        tv: 1,
      },
      -10
    );
    expect(verifyAuthJwt(token)).toBeNull();
  });
});
