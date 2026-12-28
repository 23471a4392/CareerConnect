import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_HINT_PW } from '../constants';
import { clearMemoryStorageForTests } from '../data/storage';
import { getAuditLogs } from '../services/auditService';
import { signIn } from '../services/authService';
import { ensureDatabase } from '../services/dbService';
import { getNotificationsForUser } from '../services/notificationService';
import { getAllSeekersWithUsers, setSeekerVerification } from '../services/profileService';

describe('candidate profile verification', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
    ensureDatabase();
  });

  it('allows admin to verify and unverify a candidate with audit log and notification', () => {
    const admin = signIn({
      email: DEMO_ADMIN_EMAIL,
      password: DEMO_ADMIN_HINT_PW,
      expectedRole: 'admin',
    });
    const seeker = getAllSeekersWithUsers()[0];

    const verified = setSeekerVerification(admin.id, seeker.id, true);
    expect(verified.isVerified).toBe(true);
    expect(verified.verifiedAt).toBeTruthy();

    const logs = getAuditLogs();
    expect(logs.some((l) => l.action === 'user_status_changed' && l.targetId === seeker.id)).toBe(true);

    const notes = getNotificationsForUser(seeker.id);
    expect(notes.some((n) => n.title === 'Profile Verified')).toBe(true);

    const unverified = setSeekerVerification(admin.id, seeker.id, false);
    expect(unverified.isVerified).toBe(false);
    expect(unverified.verifiedAt).toBeUndefined();
  });

  it('blocks non-admin accounts from verifying profiles', () => {
    const seeker = getAllSeekersWithUsers()[0];
    expect(() => setSeekerVerification(seeker.id, seeker.id, true)).toThrow(/admin/i);
  });
});
