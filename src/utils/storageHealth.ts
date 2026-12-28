import { DatabaseSchema } from '../types';

export const DEFAULT_LOCAL_STORAGE_QUOTA_BYTES = 5 * 1024 * 1024; // 5 MB conservative browser limit

export type StorageHealthStatus = 'healthy' | 'warning' | 'critical';

export interface StorageHealthReport {
  estimatedBytes: number;
  quotaBytes: number;
  usagePercent: number;
  status: StorageHealthStatus;
  schemaVersion: number;
  counts: {
    users: number;
    jobs: number;
    applications: number;
    interviews: number;
    offers: number;
    messages: number;
    notifications: number;
    auditLogs: number;
  };
}

/**
 * Computes conservative LocalStorage utilization and entity diagnostics for Admin Settings.
 * Estimates UTF-16 byte length (2 bytes per JS string code unit) to match browser storage limits.
 */
export function computeStorageHealth(
  db: DatabaseSchema,
  quotaBytes = DEFAULT_LOCAL_STORAGE_QUOTA_BYTES,
): StorageHealthReport {
  const serialized = JSON.stringify(db);
  const estimatedBytes = serialized.length * 2;
  const safeQuota = Math.max(1, quotaBytes);
  const usagePercent = Math.min(100, Math.round((estimatedBytes / safeQuota) * 1000) / 10);

  let status: StorageHealthStatus = 'healthy';
  if (usagePercent >= 85) {
    status = 'critical';
  } else if (usagePercent >= 60) {
    status = 'warning';
  }

  return {
    estimatedBytes,
    quotaBytes: safeQuota,
    usagePercent,
    status,
    schemaVersion: db.schemaVersion,
    counts: {
      users: db.users.length,
      jobs: db.jobs.length,
      applications: db.applications.length,
      interviews: (db.interviews || []).length,
      offers: (db.offers || []).length,
      messages: (db.messages || []).length,
      notifications: db.notifications.length,
      auditLogs: (db.auditLogs || []).length,
    },
  };
}
