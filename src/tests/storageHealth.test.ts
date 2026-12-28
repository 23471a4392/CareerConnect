import { describe, expect, it } from 'vitest';
import { clearMemoryStorageForTests } from '../data/storage';
import { ensureDatabase } from '../services/dbService';
import { computeStorageHealth } from '../utils/storageHealth';

describe('computeStorageHealth', () => {
  it('computes entity counts and healthy status under normal quota', () => {
    clearMemoryStorageForTests();
    const db = ensureDatabase();
    const report = computeStorageHealth(db);

    expect(report.status).toBe('healthy');
    expect(report.estimatedBytes).toBeGreaterThan(0);
    expect(report.usagePercent).toBeLessThan(60);
    expect(report.counts.jobs).toBe(db.jobs.length);
    expect(report.counts.users).toBe(db.users.length);
    expect(report.counts.applications).toBe(db.applications.length);
    expect(report.schemaVersion).toBe(db.schemaVersion);
  });

  it('classifies warning and critical utilization thresholds accurately', () => {
    clearMemoryStorageForTests();
    const db = ensureDatabase();
    const baseBytes = computeStorageHealth(db).estimatedBytes;

    const warningReport = computeStorageHealth(db, Math.round(baseBytes / 0.7));
    expect(warningReport.status).toBe('warning');

    const criticalReport = computeStorageHealth(db, Math.round(baseBytes / 0.9));
    expect(criticalReport.status).toBe('critical');
    expect(criticalReport.usagePercent).toBeLessThanOrEqual(100);
  });
});
