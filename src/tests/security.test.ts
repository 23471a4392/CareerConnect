import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_HINT_PW } from '../constants';
import { clearMemoryStorageForTests, writeSession } from '../data/storage';
import { getCurrentSession, signIn } from '../services/authService';
import { ensureDatabase } from '../services/dbService';
import {
  checkLoginRateLimit,
  recordFailedLoginAttempt,
  resetLoginRateLimit,
} from '../utils/rateLimit';

describe('client security guards', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
    resetLoginRateLimit();
    ensureDatabase();
  });

  it('locks login after 5 failed attempts and clears on window expiry or reset', () => {
    const start = 1_000_000;
    for (let i = 0; i < 5; i++) {
      recordFailedLoginAttempt('tester@example.com', start + i * 1000);
    }
    const blocked = checkLoginRateLimit('tester@example.com', start + 10_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    const afterExpiry = checkLoginRateLimit('tester@example.com', start + 70_000);
    expect(afterExpiry.allowed).toBe(true);

    expect(() =>
      signIn({ email: DEMO_ADMIN_EMAIL, password: 'wrong-password' }),
    ).toThrow(/Invalid/i);
    resetLoginRateLimit(DEMO_ADMIN_EMAIL);
    expect(signIn({ email: DEMO_ADMIN_EMAIL, password: DEMO_ADMIN_HINT_PW }).role).toBe('admin');
  });

  it('expires stale sessions past the 12-hour TTL', () => {
    const admin = signIn({ email: DEMO_ADMIN_EMAIL, password: DEMO_ADMIN_HINT_PW });
    expect(getCurrentSession()?.userId).toBe(admin.id);

    // Backdate session 13 hours
    writeSession({
      userId: admin.id,
      role: admin.role,
      createdAt: new Date(Date.now() - 13 * 60 * 60 * 1000).toISOString(),
    });
    expect(getCurrentSession()).toBeNull();
  });
});
