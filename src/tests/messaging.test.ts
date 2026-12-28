import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_HINT_PW, DEMO_SEEKER_HINT_PW } from '../constants';
import { clearMemoryStorageForTests } from '../data/storage';
import { signIn } from '../services/authService';
import { ensureDatabase } from '../services/dbService';
import {
  getMessagesBetween,
  getUnreadMessageCountForUser,
  markThreadRead,
  sendMessage,
} from '../services/messageService';
import { getNotificationsForUser } from '../services/notificationService';

describe('in-app messaging service', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
    ensureDatabase();
  });

  it('sends bidirectional messages, tracks unread counts, and notifies recipients', () => {
    const admin = signIn({
      email: DEMO_ADMIN_EMAIL,
      password: DEMO_ADMIN_HINT_PW,
      expectedRole: 'admin',
    });
    const seeker = signIn({
      email: 'ananya.sharma@careerconnect.local',
      password: DEMO_SEEKER_HINT_PW,
      expectedRole: 'job_seeker',
    });

    sendMessage({
      senderId: admin.id,
      recipientId: seeker.id,
      body: 'Hi Ananya, are you free for a quick call tomorrow?',
    });
    expect(getUnreadMessageCountForUser(seeker.id)).toBe(1);
    expect(
      getNotificationsForUser(seeker.id).some((n) => n.title.includes('New Message')),
    ).toBe(true);

    markThreadRead(seeker.id, admin.id);
    expect(getUnreadMessageCountForUser(seeker.id)).toBe(0);

    sendMessage({
      senderId: seeker.id,
      recipientId: admin.id,
      body: 'Yes! 11 AM works great for me.',
    });
    const thread = getMessagesBetween(admin.id, seeker.id);
    expect(thread).toHaveLength(2);
    expect(getUnreadMessageCountForUser(admin.id)).toBe(1);
  });
});
