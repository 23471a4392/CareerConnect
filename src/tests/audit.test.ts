import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_HINT_PW } from '../constants';
import { clearMemoryStorageForTests } from '../data/storage';
import { updateApplicationStatus } from '../services/applicationService';
import { buildAuditLogsCsv, getAuditLogs } from '../services/auditService';
import { signIn, toggleUserActiveStatus } from '../services/authService';
import { ensureDatabase } from '../services/dbService';
import { cloneJob, setJobStatus } from '../services/jobService';
import { getAllSeekersWithUsers } from '../services/profileService';

describe('admin activity audit logs', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
    ensureDatabase();
  });

  it('records job, application, and user status actions and exports CSV', () => {
    const admin = signIn({
      email: DEMO_ADMIN_EMAIL,
      password: DEMO_ADMIN_HINT_PW,
      expectedRole: 'admin',
    });
    const db = ensureDatabase();
    const { job: cloned } = cloneJob(admin.id, db.jobs[0].id);
    setJobStatus(admin.id, cloned.id, 'Active');

    const app = db.applications.find((a) => a.status === 'Pending')!;
    updateApplicationStatus(admin.id, app.id, 'Shortlisted', 'Audit test remark');

    const seeker = getAllSeekersWithUsers()[0];
    toggleUserActiveStatus(admin.id, seeker.id, false);

    const logs = getAuditLogs();
    expect(logs.some((l) => l.action === 'job_cloned' && l.targetId === cloned.id)).toBe(true);
    expect(logs.some((l) => l.action === 'job_status_changed' && l.targetId === cloned.id)).toBe(true);
    expect(logs.some((l) => l.action === 'application_status_changed' && l.targetId === app.id)).toBe(true);
    expect(logs.some((l) => l.action === 'user_status_changed' && l.targetId === seeker.id)).toBe(true);

    const csvLines = buildAuditLogsCsv(logs).split('\n');
    expect(csvLines[0]).toBe('Audit ID,Timestamp,Actor,Action,Target Type,Target ID,Summary');
    expect(csvLines.length).toBe(logs.length + 1);
  });
});
