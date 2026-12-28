import { APPLICATION_STATUSES, JOB_TYPES } from '../constants';
import { AnalyticsFilter, Application, Job, User } from '../types';
import { escapeCsvCell, formatMonthLabel, getMonthKey } from '../utils/format';
import { ensureDatabase } from './dbService';

export interface PortalStats {
  totalJobs: number;
  activeJobs: number;
  inactiveJobs: number;
  expiredJobs: number;
  closedJobs: number;
  totalSeekers: number;
  totalApplications: number;
  pendingApplications: number;
  underReviewApplications: number;
  shortlistedApplications: number;
  acceptedApplications: number;
  rejectedApplications: number;
}

export function getPortalStats(): PortalStats {
  const db = ensureDatabase();
  const jobs = db.jobs;
  const seekers = db.users.filter((u) => u.role === 'job_seeker');
  const apps = db.applications;

  return {
    totalJobs: jobs.length,
    activeJobs: jobs.filter((j) => j.status === 'Active').length,
    inactiveJobs: jobs.filter((j) => j.status === 'Inactive').length,
    expiredJobs: jobs.filter((j) => j.status === 'Expired').length,
    closedJobs: jobs.filter((j) => j.status === 'Closed').length,
    totalSeekers: seekers.length,
    totalApplications: apps.length,
    pendingApplications: apps.filter((a) => a.status === 'Pending').length,
    underReviewApplications: apps.filter((a) => a.status === 'Under Review').length,
    shortlistedApplications: apps.filter((a) => a.status === 'Shortlisted').length,
    acceptedApplications: apps.filter((a) => a.status === 'Accepted').length,
    rejectedApplications: apps.filter((a) => a.status === 'Rejected').length,
  };
}

function inDateRange(iso: string, startDate?: string, endDate?: string): boolean {
  const day = iso.slice(0, 10);
  if (startDate && day < startDate) return false;
  if (endDate && day > endDate) return false;
  return true;
}

export interface AnalyticsFilterResultStage {
  stage: string;
  count: number;
  conversionPct: number;
}

export interface AnalyticsReport {
  totalJobsPosted: number;
  totalApplicationsReceived: number;
  acceptedCount: number;
  rejectedCount: number;
  conversionRate: number;
  recruitmentFunnel: AnalyticsFilterResultStage[];
  applicationsByCategory: { name: string; count: number }[];
  applicationsByJobType: { name: string; count: number }[];
  statusDistribution: { name: string; value: number; fill: string }[];
  acceptedVsRejected: { name: string; accepted: number; rejected: number }[];
  mostPopularJobs: { jobId: string; name: string; company: string; count: number }[];
  monthlyApplications: { month: string; applications: number; accepted: number; rejected: number }[];
  seekerRegistrations: { month: string; registrations: number }[];
  filteredApplications: Application[];
}

const STATUS_COLORS: Record<string, string> = {
  Pending: '#C76535',
  'Under Review': '#8A7E5A',
  Shortlisted: '#2F8A6A',
  Accepted: '#1B6B4F',
  Rejected: '#9E3A34',
};

export function computeAnalytics(filter: AnalyticsFilter = {}): AnalyticsReport {
  const db = ensureDatabase();
  const catFilter = filter.category && filter.category !== 'All' ? filter.category : null;

  const jobs: Job[] = db.jobs.filter((j) => {
    if (catFilter && j.category !== catFilter) return false;
    return inDateRange(j.createdAt, filter.startDate, filter.endDate);
  });

  const jobMap = new Map(db.jobs.map((j) => [j.id, j]));

  const applications: Application[] = db.applications.filter((a) => {
    if (catFilter && a.jobCategory !== catFilter) return false;
    return inDateRange(a.appliedAt, filter.startDate, filter.endDate);
  });

  const seekers: User[] = db.users.filter(
    (u) => u.role === 'job_seeker' && inDateRange(u.createdAt, filter.startDate, filter.endDate),
  );

  // Applications by category
  const byCat = new Map<string, number>();
  for (const app of applications) {
    byCat.set(app.jobCategory, (byCat.get(app.jobCategory) || 0) + 1);
  }
  const applicationsByCategory = Array.from(byCat.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  // Applications by job type
  const byType = new Map<string, number>(JOB_TYPES.map((t) => [t, 0]));
  for (const app of applications) {
    const job = jobMap.get(app.jobId);
    const t = job?.jobType || 'Full-Time';
    byType.set(t, (byType.get(t) || 0) + 1);
  }
  const applicationsByJobType = Array.from(byType.entries())
    .map(([name, count]) => ({ name, count }))
    .filter((item) => item.count > 0 || applications.length === 0);

  // Status distribution
  const statusDistribution = APPLICATION_STATUSES.map((status) => ({
    name: status,
    value: applications.filter((a) => a.status === status).length,
    fill: STATUS_COLORS[status] || '#546159',
  })).filter((item) => item.value > 0);

  // Most popular jobs
  const byJob = new Map<string, { jobId: string; name: string; company: string; count: number }>();
  for (const app of applications) {
    const existing = byJob.get(app.jobId);
    if (existing) {
      existing.count++;
    } else {
      byJob.set(app.jobId, {
        jobId: app.jobId,
        name: app.jobTitle.length > 28 ? `${app.jobTitle.slice(0, 26)}…` : app.jobTitle,
        company: app.companyName,
        count: 1,
      });
    }
  }
  const mostPopularJobs = Array.from(byJob.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Monthly application trends + accepted vs rejected
  const monthlyMap = new Map<string, { applications: number; accepted: number; rejected: number }>();
  for (const app of applications) {
    const key = getMonthKey(app.appliedAt);
    const cur = monthlyMap.get(key) || { applications: 0, accepted: 0, rejected: 0 };
    cur.applications++;
    if (app.status === 'Accepted') cur.accepted++;
    if (app.status === 'Rejected') cur.rejected++;
    monthlyMap.set(key, cur);
  }
  const monthlyApplications = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, vals]) => ({
      month: formatMonthLabel(key),
      ...vals,
    }));

  const acceptedVsRejected = monthlyApplications.map((m) => ({
    name: m.month,
    accepted: m.accepted,
    rejected: m.rejected,
  }));

  // Seeker registration trends
  const regMap = new Map<string, number>();
  for (const u of seekers) {
    const key = getMonthKey(u.createdAt);
    regMap.set(key, (regMap.get(key) || 0) + 1);
  }
  const seekerRegistrations = Array.from(regMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, registrations]) => ({
      month: formatMonthLabel(key),
      registrations,
    }));

  const acceptedCount = applications.filter((a) => a.status === 'Accepted').length;
  const rejectedCount = applications.filter((a) => a.status === 'Rejected').length;
  const conversionRate =
    applications.length > 0 ? Math.round((acceptedCount / applications.length) * 100) : 0;

  // Recruitment funnel stages based on cumulative stage progression
  const appIdSet = new Set(applications.map((a) => a.id));
  const reachedStatus = (targets: string[]) =>
    applications.filter(
      (a) =>
        targets.includes(a.status) ||
        a.statusHistory.some((h) => targets.includes(h.status)),
    ).length;

  const totalApplied = applications.length;
  const reviewed = reachedStatus(['Under Review', 'Shortlisted', 'Accepted']);
  const shortlisted = reachedStatus(['Shortlisted', 'Accepted']);
  const interviewed = new Set(
    (db.interviews || [])
      .filter((i) => appIdSet.has(i.applicationId))
      .map((i) => i.applicationId),
  ).size;
  const offered = new Set(
    (db.offers || [])
      .filter((o) => appIdSet.has(o.applicationId) && o.status !== 'Draft')
      .map((o) => o.applicationId),
  ).size;
  const pct = (n: number) => (totalApplied > 0 ? Math.round((n / totalApplied) * 100) : 0);

  const recruitmentFunnel: AnalyticsFilterResultStage[] = [
    { stage: 'Applied', count: totalApplied, conversionPct: totalApplied > 0 ? 100 : 0 },
    { stage: 'Reviewed', count: reviewed, conversionPct: pct(reviewed) },
    { stage: 'Shortlisted', count: shortlisted, conversionPct: pct(shortlisted) },
    { stage: 'Interviewed', count: interviewed, conversionPct: pct(interviewed) },
    { stage: 'Offered', count: offered, conversionPct: pct(offered) },
    { stage: 'Accepted', count: acceptedCount, conversionPct: pct(acceptedCount) },
  ];

  return {
    totalJobsPosted: jobs.length,
    totalApplicationsReceived: applications.length,
    acceptedCount,
    rejectedCount,
    conversionRate,
    recruitmentFunnel,
    applicationsByCategory,
    applicationsByJobType,
    statusDistribution,
    acceptedVsRejected,
    mostPopularJobs,
    monthlyApplications,
    seekerRegistrations,
    filteredApplications: applications,
  };
}

export function buildApplicationsCsv(applications: Application[]): string {
  const headers = [
    'Application ID',
    'Candidate Name',
    'Email',
    'Phone',
    'Job ID',
    'Job Title',
    'Company',
    'Category',
    'Status',
    'Applied Date',
    'Last Updated',
  ];
  const rows = applications.map((a) =>
    [
      a.id,
      a.candidateName,
      a.candidateEmail,
      a.candidatePhone,
      a.jobId,
      a.jobTitle,
      a.companyName,
      a.jobCategory,
      a.status,
      a.appliedAt.slice(0, 10),
      a.updatedAt.slice(0, 10),
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}

export function buildJobsCsv(jobs: Job[], appCounts: Record<string, number> = {}): string {
  const headers = [
    'Job ID',
    'Title',
    'Company',
    'Category',
    'Job Type',
    'Work Mode',
    'Location',
    'Salary',
    'Openings',
    'Qualification',
    'Experience',
    'Deadline',
    'Status',
    'Applicants',
    'Posted Date',
  ];
  const rows = jobs.map((j) =>
    [
      j.id,
      j.title,
      j.companyName,
      j.category,
      j.jobType,
      j.workMode,
      j.location,
      j.salary,
      j.openings,
      j.qualification,
      j.experienceRequired,
      j.deadline,
      j.status,
      appCounts[j.id] || 0,
      j.createdAt.slice(0, 10),
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}

export function buildSeekersCsv(
  seekers: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    isActive: boolean;
    createdAt: string;
    applicationsCount: number;
    acceptedCount: number;
    profile?: {
      qualification: string;
      location: string;
      experienceLevel: string;
      skills: string[];
      preferredCategories: string[];
    };
  }[],
): string {
  const headers = [
    'User ID',
    'Full Name',
    'Email',
    'Phone',
    'Qualification',
    'Experience Level',
    'Location',
    'Skills',
    'Preferred Categories',
    'Applications',
    'Accepted',
    'Account Status',
    'Joined Date',
  ];
  const rows = seekers.map((s) =>
    [
      s.id,
      s.fullName,
      s.email,
      s.phone,
      s.profile?.qualification || '',
      s.profile?.experienceLevel || '',
      s.profile?.location || '',
      (s.profile?.skills || []).join('; '),
      (s.profile?.preferredCategories || []).join('; '),
      s.applicationsCount,
      s.acceptedCount,
      s.isActive ? 'Active' : 'Deactivated',
      s.createdAt.slice(0, 10),
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}
