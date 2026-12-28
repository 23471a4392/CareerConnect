import { beforeEach, describe, expect, it } from 'vitest';
import { clearMemoryStorageForTests } from '../data/storage';
import { buildApplicationsCsv, computeAnalytics, getPortalStats } from '../services/analyticsService';
import { ensureDatabase } from '../services/dbService';

describe('analytics service', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
    ensureDatabase();
  });

  it('derives consistent portal KPI counts from stored entities', () => {
    const stats = getPortalStats();
    expect(stats.totalJobs).toBe(
      stats.activeJobs + stats.inactiveJobs + stats.expiredJobs + stats.closedJobs,
    );
    expect(stats.totalApplications).toBe(
      stats.pendingApplications +
        stats.underReviewApplications +
        stats.shortlistedApplications +
        stats.acceptedApplications +
        stats.rejectedApplications,
    );
  });

  it('filters analytics cleanly by category and date range', () => {
    const filtered = computeAnalytics({ category: 'Data Analytics' });
    expect(filtered.totalApplicationsReceived).toBeGreaterThanOrEqual(1);
    expect(
      filtered.filteredApplications.every((a) => a.jobCategory === 'Data Analytics'),
    ).toBe(true);

    const empty = computeAnalytics({ startDate: '2099-01-01', endDate: '2099-12-31' });
    expect(empty.totalApplicationsReceived).toBe(0);
    expect(empty.conversionRate).toBe(0);
  });

  it('builds well-formed CSV export rows with proper header', () => {
    const report = computeAnalytics();
    const lines = buildApplicationsCsv(report.filteredApplications).split('\n');
    expect(lines[0]).toBe(
      'Application ID,Candidate Name,Email,Phone,Job ID,Job Title,Company,Category,Status,Applied Date,Last Updated',
    );
    expect(lines.length).toBe(report.filteredApplications.length + 1);
  });
});
