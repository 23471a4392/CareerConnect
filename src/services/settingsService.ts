import { createSeedDatabase } from '../data/seed';
import { clearAllBlobs, writeDatabase, writeSession } from '../data/storage';
import { ContactInquiry, DatabaseSchema, NotificationPreferences, PortalSettings } from '../types';
import { generateEntityId } from '../utils/id';
import { isValidEmail } from '../utils/validation';
import { assertAdmin, ensureDatabase, getOriginUrl, mutateDatabase } from './dbService';
import { notifyAdmins } from './notificationService';

export function getPortalSettings(): PortalSettings {
  return ensureDatabase().settings;
}

export function updatePortalSettings(
  adminUserId: string,
  patch: Partial<Omit<PortalSettings, 'updatedAt'>>,
): PortalSettings {
  return mutateDatabase((db) => {
    assertAdmin(db, adminUserId);
    db.settings = {
      ...db.settings,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    return { ...db.settings };
  });
}

export function setThemeMode(mode: 'light' | 'dark'): void {
  mutateDatabase((db) => {
    db.settings.themeMode = mode;
    db.settings.updatedAt = new Date().toISOString();
  });
}

export function updateAdminProfile(
  adminUserId: string,
  fullName: string,
  phone: string,
  preferences: NotificationPreferences,
): void {
  mutateDatabase((db) => {
    const admin = assertAdmin(db, adminUserId);
    if (fullName.trim().length < 2) throw new Error('Full name is required.');
    admin.fullName = fullName.trim();
    admin.phone = phone.trim();
    admin.updatedAt = new Date().toISOString();
    db.adminPreferences = { ...preferences };
  });
}

export function submitContactInquiry(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): ContactInquiry {
  if (input.name.trim().length < 2) throw new Error('Please enter your name.');
  if (!isValidEmail(input.email)) throw new Error('Please enter a valid email address.');
  if (input.subject.trim().length < 3) throw new Error('Please enter a subject.');
  if (input.message.trim().length < 10) throw new Error('Please enter a message (at least 10 characters).');

  return mutateDatabase((db) => {
    const inquiry: ContactInquiry = {
      id: generateEntityId('INQ'),
      name: input.name.trim(),
      email: input.email.trim(),
      subject: input.subject.trim(),
      message: input.message.trim(),
      createdAt: new Date().toISOString(),
    };
    db.contactInquiries.unshift(inquiry);

    notifyAdmins(db, {
      type: 'contact_inquiry',
      title: 'New Contact Inquiry',
      message: `${inquiry.name} sent a message: "${inquiry.subject}".`,
      candidateName: inquiry.name,
      actionUrl: '/admin/notifications',
    });

    return inquiry;
  });
}

export function exportDatabaseJson(): string {
  return JSON.stringify(ensureDatabase(), null, 2);
}

export function importDatabaseJson(adminUserId: string, rawJson: string): void {
  let parsed: DatabaseSchema;
  try {
    parsed = JSON.parse(rawJson) as DatabaseSchema;
  } catch {
    throw new Error('Selected file is not valid JSON.');
  }
  if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.jobs)) {
    throw new Error('Invalid CareerConnect backup format.');
  }
  const db = ensureDatabase();
  assertAdmin(db, adminUserId);
  writeDatabase(parsed);
}

export async function resetDemoData(): Promise<void> {
  await clearAllBlobs();
  const fresh = createSeedDatabase(getOriginUrl());
  writeDatabase(fresh);
  writeSession(null);
}
