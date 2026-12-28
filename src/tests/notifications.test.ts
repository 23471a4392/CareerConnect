import { beforeEach, describe, expect, it } from 'vitest';
import { clearMemoryStorageForTests } from '../data/storage';
import { ensureDatabase, mutateDatabase } from '../services/dbService';
import {
  appendNotification,
  clearReadNotifications,
  deleteNotification,
  getNotificationsForUser,
  getUnreadCountForUser,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService';

describe('notification service', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
    ensureDatabase();
  });

  it('deduplicates notifications by dedupeKey and keeps recipients isolated', () => {
    mutateDatabase((db) => {
      const first = appendNotification(db, {
        recipientId: 'USR-ALPHA',
        recipientRole: 'job_seeker',
        type: 'job_posted',
        title: 'First Alert',
        message: 'Role opened.',
        dedupeKey: 'dedupe-key-1',
      });
      const dup = appendNotification(db, {
        recipientId: 'USR-ALPHA',
        recipientRole: 'job_seeker',
        type: 'job_posted',
        title: 'Duplicate Alert',
        message: 'Should be suppressed.',
        dedupeKey: 'dedupe-key-1',
      });
      const other = appendNotification(db, {
        recipientId: 'USR-BETA',
        recipientRole: 'job_seeker',
        type: 'status_updated',
        title: 'Beta Private',
        message: 'Visible only to Beta.',
        dedupeKey: 'dedupe-key-1',
      });
      expect(first).not.toBeNull();
      expect(dup).toBeNull();
      expect(other).not.toBeNull();
    });

    const alpha = getNotificationsForUser('USR-ALPHA');
    const beta = getNotificationsForUser('USR-BETA');
    expect(alpha).toHaveLength(1);
    expect(beta).toHaveLength(1);
    expect(alpha[0].title).toBe('First Alert');
    expect(getUnreadCountForUser('USR-ALPHA')).toBe(1);

    markNotificationRead('USR-ALPHA', alpha[0].id);
    expect(getUnreadCountForUser('USR-ALPHA')).toBe(0);
    expect(getUnreadCountForUser('USR-BETA')).toBe(1);

    clearReadNotifications('USR-ALPHA');
    expect(getNotificationsForUser('USR-ALPHA')).toHaveLength(0);
    expect(getNotificationsForUser('USR-BETA')).toHaveLength(1);

    markAllNotificationsRead('USR-BETA');
    expect(getUnreadCountForUser('USR-BETA')).toBe(0);

    deleteNotification('USR-BETA', beta[0].id);
    expect(getNotificationsForUser('USR-BETA')).toHaveLength(0);
  });
});
