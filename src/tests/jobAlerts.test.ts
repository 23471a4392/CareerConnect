import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_HINT_PW } from '../constants';
import { clearMemoryStorageForTests } from '../data/storage';
import { signIn } from '../services/authService';
import { ensureDatabase } from '../services/dbService';
import {
  createJobAlert,
  deleteJobAlert,
  getMatchingJobsForAlert,
  runJobAlertScan,
  toggleJobAlert,
} from '../services/jobAlertService';
import { createJob } from '../services/jobService';
import { getNotificationsForUser } from '../services/notificationService';
import { getAllSeekersWithUsers } from '../services/profileService';

describe('saved job alerts', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
    ensureDatabase();
  });

  it('creates alerts, matches active jobs, deduplicates notifications, and supports pause/delete', () => {
    const admin = signIn({
      email: DEMO_ADMIN_EMAIL,
      password: DEMO_ADMIN_HINT_PW,
      expectedRole: 'admin',
    });
    const seeker = getAllSeekersWithUsers()[0];
    const futureDeadline = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

    createJob(admin.id, {
      title: 'Unique Alert Matching Rust Engineer',
      companyName: 'SignalStack Labs',
      category: 'Software Development',
      jobType: 'Full-Time',
      description: 'Build reliable distributed services using Rust and PostgreSQL.',
      requiredSkills: ['Rust', 'PostgreSQL'],
      qualification: 'B.Tech / B.E.',
      experienceRequired: 'Junior (1-3 yrs)',
      salary: '14 LPA',
      location: 'Remote',
      workMode: 'Remote',
      openings: 2,
      deadline: futureDeadline,
    });

    const alert = createJobAlert(seeker.id, {
      label: 'Remote Rust Roles',
      keyword: 'Rust',
      workMode: 'Remote',
      minSalaryLpa: 10,
    });

    const matches = getMatchingJobsForAlert(alert, ensureDatabase().jobs);
    expect(matches).toHaveLength(1);

    const firstScan = runJobAlertScan(seeker.id);
    expect(firstScan).toBe(1);
    const secondScan = runJobAlertScan(seeker.id);
    expect(secondScan).toBe(0);

    const notes = getNotificationsForUser(seeker.id);
    expect(notes.some((n) => n.title === 'Job Alert: Remote Rust Roles')).toBe(true);

    expect(toggleJobAlert(seeker.id, alert.id)).toBe(false);
    deleteJobAlert(seeker.id, alert.id);
    expect(ensureDatabase().profiles.find((p) => p.userId === seeker.id)?.savedAlerts).toHaveLength(0);
  });

  it('requires at least one search criterion when creating an alert', () => {
    const seeker = getAllSeekersWithUsers()[0];
    expect(() => createJobAlert(seeker.id, { label: 'Empty Alert' })).toThrow(/at least one filter/i);
  });
});
