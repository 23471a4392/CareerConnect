import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_HINT_PW } from '../constants';
import { clearMemoryStorageForTests } from '../data/storage';
import { signIn } from '../services/authService';
import { ensureDatabase } from '../services/dbService';
import { getNotificationsForUser } from '../services/notificationService';
import { getAllSeekersWithUsers } from '../services/profileService';
import {
  exportDatabaseJson,
  getPortalSettings,
  importDatabaseJson,
  submitContactInquiry,
  updatePortalSettings,
} from '../services/settingsService';

describe('settings, backup, and contact inquiry services', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
    ensureDatabase();
  });

  it('validates contact inquiries and notifies active admins', () => {
    const admin = signIn({
      email: DEMO_ADMIN_EMAIL,
      password: DEMO_ADMIN_HINT_PW,
      expectedRole: 'admin',
    });

    expect(() =>
      submitContactInquiry({
        name: 'A',
        email: 'bad-email',
        subject: 'Hi',
        message: 'short',
      }),
    ).toThrow();

    const inquiry = submitContactInquiry({
      name: 'Riya Kapoor',
      email: 'riya@careerconnect.local',
      subject: 'Campus Hiring Partnership',
      message: 'We would like to post 5 software engineering internship roles.',
    });
    expect(inquiry.id).toMatch(/^INQ-/);

    const adminNotes = getNotificationsForUser(admin.id);
    expect(adminNotes.some((n) => n.type === 'contact_inquiry' && n.message.includes('Campus Hiring Partnership'))).toBe(true);
  });

  it('updates portal settings and round-trips JSON backups safely', () => {
    const admin = signIn({
      email: DEMO_ADMIN_EMAIL,
      password: DEMO_ADMIN_HINT_PW,
      expectedRole: 'admin',
    });
    const seeker = getAllSeekersWithUsers()[0];

    updatePortalSettings(admin.id, {
      supportEmail: 'helpdesk@careerconnect.local',
      deadlineReminderDays: 5,
    });
    const snapshot = exportDatabaseJson();

    expect(() => importDatabaseJson(admin.id, '{not-json')).toThrow(/not valid JSON/i);
    expect(() => importDatabaseJson(admin.id, JSON.stringify({ users: 'bad' }))).toThrow(/Invalid CareerConnect backup/i);
    expect(() => importDatabaseJson(seeker.id, snapshot)).toThrow(/admin/i);

    updatePortalSettings(admin.id, { supportEmail: 'other@careerconnect.local' });
    importDatabaseJson(admin.id, snapshot);

    expect(getPortalSettings().supportEmail).toBe('helpdesk@careerconnect.local');
    expect(getPortalSettings().deadlineReminderDays).toBe(5);
  });
});
