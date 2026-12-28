import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_HINT_PW } from '../constants';
import { clearMemoryStorageForTests } from '../data/storage';
import { submitApplication } from '../services/applicationService';
import { getAuditLogs } from '../services/auditService';
import { signIn } from '../services/authService';
import { ensureDatabase } from '../services/dbService';
import { createJob } from '../services/jobService';
import { updatePortalSettings } from '../services/settingsService';
import { getNotificationsForUser } from '../services/notificationService';
import { getAllSeekersWithUsers } from '../services/profileService';
import { matchJobToProfile } from '../utils/match';

describe('workflow automation rules', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
    ensureDatabase();
  });

  it('auto-shortlists high-fit applicants and appends custom acknowledgement text', () => {
    const admin = signIn({
      email: DEMO_ADMIN_EMAIL,
      password: DEMO_ADMIN_HINT_PW,
      expectedRole: 'admin',
    });
    const seeker = getAllSeekersWithUsers()[0];
    const profile = seeker.profile!;

    const futureDeadline = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
    const { job } = createJob(admin.id, {
      title: 'Senior Full-Stack Match Test Role',
      companyName: 'CareerConnect Test Labs',
      category: profile.preferredCategories[0] || 'Software Development',
      jobType: 'Full-Time',
      description: 'Dedicated automated workflow test role matching candidate skills and location.',
      requiredSkills: profile.skills.length > 0 ? profile.skills.slice(0, 3) : ['TypeScript'],
      qualification: profile.qualification || 'B.Tech',
      experienceRequired: profile.experienceLevel,
      salary: '12 LPA',
      location: profile.location || 'Remote',
      workMode: 'Remote',
      openings: 2,
      deadline: futureDeadline,
    });

    const expectedScore = matchJobToProfile(job, profile).score;
    expect(expectedScore).toBeGreaterThanOrEqual(60);

    updatePortalSettings(admin.id, {
      autoShortlistMinMatchPct: 60,
      autoAckMessage: 'Expect an update within 48 hours.',
    });

    const app = submitApplication(seeker.id, {
      jobId: job.id,
      coverLetter: 'I have strong experience aligned directly with this role and its core stack.',
    });

    expect(app.status).toBe('Shortlisted');
    expect(app.statusHistory).toHaveLength(2);
    expect(app.statusHistory[1].updatedBy).toBe('CareerConnect Automation');

    const logs = getAuditLogs();
    expect(
      logs.some((l) => l.actorId === 'system-automation' && l.targetId === app.id),
    ).toBe(true);

    const seekerNotes = getNotificationsForUser(seeker.id);
    expect(
      seekerNotes.some(
        (n) =>
          n.relatedApplicationId === app.id &&
          n.type === 'application_submitted' &&
          n.message.includes('Expect an update within 48 hours.'),
      ),
    ).toBe(true);
    expect(
      seekerNotes.some(
        (n) =>
          n.relatedApplicationId === app.id &&
          n.type === 'status_updated' &&
          n.title === 'Application Shortlisted',
      ),
    ).toBe(true);
  });

  it('keeps applications Pending when automation is disabled', () => {
    const admin = signIn({
      email: DEMO_ADMIN_EMAIL,
      password: DEMO_ADMIN_HINT_PW,
      expectedRole: 'admin',
    });
    const seeker = getAllSeekersWithUsers()[0];
    const profile = seeker.profile!;
    const futureDeadline = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

    const { job } = createJob(admin.id, {
      title: 'Manual Review Test Role',
      companyName: 'CareerConnect Test Labs',
      category: profile.preferredCategories[0] || 'Software Development',
      jobType: 'Full-Time',
      description: 'Verifies automation stays inactive when threshold is zero.',
      requiredSkills: profile.skills.length > 0 ? profile.skills.slice(0, 2) : ['React'],
      qualification: profile.qualification || 'B.Tech',
      experienceRequired: profile.experienceLevel,
      salary: '10 LPA',
      location: profile.location || 'Bengaluru',
      workMode: 'Hybrid',
      openings: 1,
      deadline: futureDeadline,
    });

    updatePortalSettings(admin.id, { autoShortlistMinMatchPct: 0, autoAckMessage: '' });

    const app = submitApplication(seeker.id, {
      jobId: job.id,
      coverLetter: 'Applying to confirm manual review remains the default when disabled.',
    });

    expect(app.status).toBe('Pending');
    expect(app.statusHistory).toHaveLength(1);
  });
});
