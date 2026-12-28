import { Job, JobCategory, SavedJobAlert, WorkMode } from '../types';
import { generateEntityId } from '../utils/id';
import { assertJobSeeker, mutateDatabase } from './dbService';
import { filterJobs } from './jobService';
import { appendNotification } from './notificationService';

export interface CreateJobAlertInput {
  label: string;
  keyword?: string;
  category?: JobCategory | 'All';
  workMode?: WorkMode | 'All';
  minSalaryLpa?: number;
}

export function getMatchingJobsForAlert(alert: SavedJobAlert, jobs: Job[]): Job[] {
  return filterJobs(jobs, {
    status: 'Active',
    search: alert.keyword || undefined,
    category: alert.category,
    workMode: alert.workMode,
    minSalaryLpa: alert.minSalaryLpa > 0 ? alert.minSalaryLpa : undefined,
    sortBy: 'latest',
  });
}

export function createJobAlert(
  seekerUserId: string,
  input: CreateJobAlertInput,
): SavedJobAlert {
  const label = input.label.trim();
  const keyword = (input.keyword || '').trim();
  const category = input.category || 'All';
  const workMode = input.workMode || 'All';
  const minSalaryLpa = Math.max(0, Number(input.minSalaryLpa) || 0);

  if (label.length < 2) throw new Error('Alert name must be at least 2 characters.');
  if (!keyword && category === 'All' && workMode === 'All' && minSalaryLpa === 0) {
    throw new Error('Specify at least one filter (keyword, category, work mode, or minimum salary).');
  }

  return mutateDatabase((db) => {
    assertJobSeeker(db, seekerUserId);
    const profile = db.profiles.find((p) => p.userId === seekerUserId);
    if (!profile) throw new Error('Candidate profile not found.');

    const alerts = profile.savedAlerts ?? (profile.savedAlerts = []);
    const duplicate = alerts.some(
      (a) =>
        a.label.toLowerCase() === label.toLowerCase() &&
        a.keyword.toLowerCase() === keyword.toLowerCase() &&
        a.category === category &&
        a.workMode === workMode &&
        a.minSalaryLpa === minSalaryLpa,
    );
    if (duplicate) throw new Error('An identical job alert already exists.');

    const alert: SavedJobAlert = {
      id: generateEntityId('ALT'),
      label,
      keyword,
      category,
      workMode,
      minSalaryLpa,
      enabled: true,
      createdAt: new Date().toISOString(),
    };
    alerts.unshift(alert);
    profile.updatedAt = alert.createdAt;
    return { ...alert };
  });
}

export function toggleJobAlert(seekerUserId: string, alertId: string): boolean {
  return mutateDatabase((db) => {
    assertJobSeeker(db, seekerUserId);
    const profile = db.profiles.find((p) => p.userId === seekerUserId);
    if (!profile || !profile.savedAlerts) throw new Error('Job alert not found.');
    const alert = profile.savedAlerts.find((a) => a.id === alertId);
    if (!alert) throw new Error('Job alert not found.');
    alert.enabled = !alert.enabled;
    profile.updatedAt = new Date().toISOString();
    return alert.enabled;
  });
}

export function deleteJobAlert(seekerUserId: string, alertId: string): void {
  mutateDatabase((db) => {
    assertJobSeeker(db, seekerUserId);
    const profile = db.profiles.find((p) => p.userId === seekerUserId);
    if (!profile || !profile.savedAlerts) return;
    profile.savedAlerts = profile.savedAlerts.filter((a) => a.id !== alertId);
    profile.updatedAt = new Date().toISOString();
  });
}

export function runJobAlertScan(seekerUserId: string): number {
  return mutateDatabase((db) => {
    assertJobSeeker(db, seekerUserId);
    const profile = db.profiles.find((p) => p.userId === seekerUserId);
    if (!profile || !profile.preferences.jobAlerts) return 0;

    const alerts = (profile.savedAlerts || []).filter((a) => a.enabled);
    if (alerts.length === 0) return 0;

    const existingKeys = new Set(
      db.notifications
        .filter((n) => n.recipientId === seekerUserId && n.dedupeKey)
        .map((n) => n.dedupeKey!),
    );
    let created = 0;

    for (const alert of alerts) {
      const matches = getMatchingJobsForAlert(alert, db.jobs);
      for (const job of matches) {
        const dedupeKey = `alert:${alert.id}:${job.id}`;
        if (existingKeys.has(dedupeKey)) continue;
        appendNotification(db, {
          recipientId: seekerUserId,
          recipientRole: 'job_seeker',
          type: 'job_posted',
          title: `Job Alert: ${alert.label}`,
          message: `${job.title} at ${job.companyName} matches your saved alert "${alert.label}".`,
          relatedJobId: job.id,
          appliedJob: job.title,
          actionUrl: `/seeker/jobs/${job.id}`,
          dedupeKey,
        });
        existingKeys.add(dedupeKey);
        created++;
      }
    }

    return created;
  });
}
