import { AuditAction, AuditLogEntry, DatabaseSchema } from '../types';
import { escapeCsvCell } from '../utils/format';
import { generateEntityId } from '../utils/id';
import { ensureDatabase } from './dbService';

const MAX_AUDIT_LOGS = 500;

export function recordAuditLog(
  db: DatabaseSchema,
  input: {
    actorId: string;
    actorName: string;
    action: AuditAction;
    targetType: 'job' | 'application' | 'user';
    targetId: string;
    summary: string;
  },
): AuditLogEntry {
  const logs = db.auditLogs ?? (db.auditLogs = []);
  const entry: AuditLogEntry = {
    id: generateEntityId('AUD'),
    actorId: input.actorId,
    actorName: input.actorName,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    summary: input.summary,
    createdAt: new Date().toISOString(),
  };
  logs.unshift(entry);
  if (logs.length > MAX_AUDIT_LOGS) {
    logs.length = MAX_AUDIT_LOGS;
  }
  return entry;
}

export function getAuditLogs(): AuditLogEntry[] {
  const db = ensureDatabase();
  return [...(db.auditLogs || [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function buildAuditLogsCsv(logs: AuditLogEntry[]): string {
  const headers = ['Audit ID', 'Timestamp', 'Actor', 'Action', 'Target Type', 'Target ID', 'Summary'];
  const rows = logs.map((l) =>
    [l.id, l.createdAt, l.actorName, l.action, l.targetType, l.targetId, l.summary]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}
