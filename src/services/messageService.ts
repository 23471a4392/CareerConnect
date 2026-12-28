import { DirectMessage } from '../types';
import { generateEntityId } from '../utils/id';
import { ensureDatabase, mutateDatabase } from './dbService';
import { appendNotification } from './notificationService';

export function buildThreadKey(userA: string, userB: string): string {
  return [userA, userB].sort().join('::');
}

export function getMessagesBetween(userA: string, userB: string): DirectMessage[] {
  const key = buildThreadKey(userA, userB);
  const db = ensureDatabase();
  return (db.messages || [])
    .filter((m) => m.threadKey === key)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function getUnreadMessageCountForUser(userId: string): number {
  const db = ensureDatabase();
  return (db.messages || []).filter((m) => m.recipientId === userId && !m.isRead).length;
}

export function sendMessage(input: {
  senderId: string;
  recipientId: string;
  body: string;
  applicationId?: string;
}): DirectMessage {
  const cleaned = input.body.trim();
  if (!cleaned) throw new Error('Message cannot be empty.');
  if (cleaned.length > 2000) throw new Error('Message must be 2000 characters or fewer.');

  return mutateDatabase((db) => {
    const sender = db.users.find((u) => u.id === input.senderId && u.isActive);
    const recipient = db.users.find((u) => u.id === input.recipientId);
    if (!sender) throw new Error('Sender account not found or inactive.');
    if (!recipient) throw new Error('Recipient account not found.');

    const messages = db.messages ?? (db.messages = []);
    const msg: DirectMessage = {
      id: generateEntityId('MSG'),
      threadKey: buildThreadKey(sender.id, recipient.id),
      applicationId: input.applicationId,
      senderId: sender.id,
      senderName: sender.fullName,
      senderRole: sender.role,
      recipientId: recipient.id,
      recipientName: recipient.fullName,
      body: cleaned,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    messages.push(msg);

    appendNotification(db, {
      recipientId: recipient.id,
      recipientRole: recipient.role,
      type: 'status_updated',
      title: `New Message from ${sender.fullName}`,
      message: cleaned.length > 120 ? `${cleaned.slice(0, 117)}…` : cleaned,
      relatedApplicationId: input.applicationId,
      actionUrl: recipient.role === 'admin' ? '/admin/messages' : '/seeker/messages',
    });

    return { ...msg };
  });
}

export function markThreadRead(readerId: string, otherUserId: string): void {
  const key = buildThreadKey(readerId, otherUserId);
  mutateDatabase((db) => {
    if (!db.messages) return;
    for (const m of db.messages) {
      if (m.threadKey === key && m.recipientId === readerId && !m.isRead) {
        m.isRead = true;
      }
    }
  });
}
