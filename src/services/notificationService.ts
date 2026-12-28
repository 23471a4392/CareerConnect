import { DatabaseSchema, Notification, NotificationType, UserRole } from '../types';
import { daysUntil } from '../utils/format';
import { generateEntityId } from '../utils/id';
import { ensureDatabase, mutateDatabase } from './dbService';

export interface CreateNotificationInput {
  recipientId: string;
  recipientRole: UserRole;
  type: NotificationType;
  title: string;
  message: string;
  relatedJobId?: string;
  relatedApplicationId?: string;
  relatedCandidateId?: string;
  candidateName?: string;
  appliedJob?: string;
  actionUrl?: string;
  dedupeKey?: string;
}

export function appendNotification(
  db: DatabaseSchema,
  input: CreateNotificationInput,
): Notification | null {
  if (input.dedupeKey) {
    const exists = db.notifications.some(
      (n) => n.recipientId === input.recipientId && n.dedupeKey === input.dedupeKey,
    );
    if (exists) return null;
  }

  const notification: Notification = {
    id: generateEntityId('NTF'),
    recipientId: input.recipientId,
    recipientRole: input.recipientRole,
    type: input.type,
    title: input.title,
    message: input.message,
    isRead: false,
    createdAt: new Date().toISOString(),
    relatedJobId: input.relatedJobId,
    relatedApplicationId: input.relatedApplicationId,
    relatedCandidateId: input.relatedCandidateId,
    candidateName: input.candidateName,
    appliedJob: input.appliedJob,
    actionUrl: input.actionUrl,
    dedupeKey: input.dedupeKey,
  };
  db.notifications.unshift(notification);
  return notification;
}

export function notifyAdmins(
  db: DatabaseSchema,
  input: Omit<CreateNotificationInput, 'recipientId' | 'recipientRole'>,
): void {
  const admins = db.users.filter((u) => u.role === 'admin' && u.isActive);
  for (const admin of admins) {
    appendNotification(db, {
      ...input,
      recipientId: admin.id,
      recipientRole: 'admin',
    });
  }
}

export function getNotificationsForUser(userId: string): Notification[] {
  const db = ensureDatabase();
  return db.notifications
    .filter((n) => n.recipientId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getUnreadCountForUser(userId: string): number {
  const db = ensureDatabase();
  return db.notifications.filter((n) => n.recipientId === userId && !n.isRead).length;
}

export function markNotificationRead(userId: string, notificationId: string): void {
  mutateDatabase((db) => {
    const target = db.notifications.find(
      (n) => n.id === notificationId && n.recipientId === userId,
    );
    if (target) target.isRead = true;
  });
}

export function markAllNotificationsRead(userId: string): void {
  mutateDatabase((db) => {
    for (const n of db.notifications) {
      if (n.recipientId === userId) n.isRead = true;
    }
  });
}

export function deleteNotification(userId: string, notificationId: string): void {
  mutateDatabase((db) => {
    db.notifications = db.notifications.filter(
      (n) => !(n.id === notificationId && n.recipientId === userId),
    );
  });
}

export function clearReadNotifications(userId: string): void {
  mutateDatabase((db) => {
    db.notifications = db.notifications.filter((n) => !(n.recipientId === userId && n.isRead));
  });
}

/**
 * Generates deduplicated deadline reminder notifications for a job seeker when saved
 * or preferred-category active jobs close within `settings.deadlineReminderDays`.
 */
export function syncDeadlineRemindersForSeeker(seekerUserId: string): number {
  const db = ensureDatabase();
  const profile = db.profiles.find((p) => p.userId === seekerUserId);
  if (!profile || !profile.preferences.deadlineReminders) return 0;

  const windowDays = db.settings.deadlineReminderDays ?? 3;
  const appliedJobIds = new Set(
    db.applications.filter((a) => a.candidateId === seekerUserId).map((a) => a.jobId),
  );

  const candidates = db.jobs.filter((job) => {
    if (job.status !== 'Active') return false;
    if (appliedJobIds.has(job.id)) return false;
    const remaining = daysUntil(job.deadline);
    if (remaining < 0 || remaining > windowDays) return false;
    return (
      profile.savedJobIds.includes(job.id) || profile.preferredCategories.includes(job.category)
    );
  });

  if (candidates.length === 0) return 0;

  let created = 0;
  mutateDatabase((draft) => {
    for (const job of candidates) {
      const remaining = daysUntil(job.deadline);
      const timing =
        remaining === 0 ? 'today' : remaining === 1 ? 'tomorrow' : `in ${remaining} days`;
      const result = appendNotification(draft, {
        recipientId: seekerUserId,
        recipientRole: 'job_seeker',
        type: 'deadline_reminder',
        title: 'Application Deadline Reminder',
        message: `${job.title} at ${job.companyName} closes ${timing} (${job.deadline}).`,
        relatedJobId: job.id,
        appliedJob: job.title,
        actionUrl: `/seeker/jobs/${job.id}`,
        dedupeKey: `deadline:${job.id}:${job.deadline}`,
      });
      if (result) created++;
    }
  });

  return created;
}
