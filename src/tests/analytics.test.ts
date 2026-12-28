import { beforeEach, describe, expect, it } from 'vitest';
import { clearMemoryStorageForTests } from '../data/storage';
import {
  buildApplicationsCsv,
  buildJobsCsv,
  buildSeekersCsv,
  computeAnalytics,
  getPortalStats,
} from '../services/analyticsService';
import { ensureDatabase } from '../services/dbService';
import { getAllSeekersWithUsers } from '../services/profileService';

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
    expect(empty.recruitmentFunnel.every((s) => s.count === 0)).toBe(true);

    const full = computeAnalytics();
    expect(full.recruitmentFunnel.map((s) => s.stage)).toEqual([
      'Applied',
      'Reviewed',
      'Shortlisted',
      'Interviewed',
      'Offered',
      'Accepted',
    ]);
    expect(full.recruitmentFunnel[0].conversionPct).toBe(100);
    expect(full.recruitmentFunnel[0].count).toBeGreaterThanOrEqual(
      full.recruitmentFunnel[1].count,
    );
  });

  it('builds well-formed CSV export rows for applications, jobs, and candidates', () => {
    const report = computeAnalytics();
    const appLines = buildApplicationsCsv(report.filteredApplications).split('\n');
    expect(appLines[0]).toBe(
      'Application ID,Candidate Name,Email,Phone,Job ID,Job Title,Company,Category,Status,Applied Date,Last Updated',
    );
    expect(appLines.length).toBe(report.filteredApplications.length + 1);

    const db = ensureDatabase();
    const jobLines = buildJobsCsv(db.jobs, { [db.jobs[0].id]: 3 }).split('\n');
    expect(jobLines[0]).toContain('Job ID,Title,Company');
    expect(jobLines.length).toBe(db.jobs.length + 1);

    const seekers = getAllSeekersWithUsers();
    const seekerLines = buildSeekersCsv(seekers).split('\n');
    expect(seekerLines[0]).toContain('User ID,Full Name,Email');
    expect(seekerLines.length).toBe(seekers.length + 1);
  });
});
