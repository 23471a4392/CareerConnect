import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEMO_ADMIN_EMAIL,
  DEMO_ADMIN_HINT_PW,
  DEMO_SEEKER_HINT_PW,
} from '../constants';
import { clearMemoryStorageForTests, readDatabase } from '../data/storage';
import { buildApplicationsCsv, computeAnalytics, getPortalStats } from '../services/analyticsService';
import {
  addAdminRemark,
  getApplicationsForCandidate,
  submitApplication,
  updateApplicationStatus,
  withdrawApplication,
} from '../services/applicationService';
import {
  changePassword,
  getCurrentUser,
  registerJobSeeker,
  signIn,
  signOut,
  toggleUserActiveStatus,
} from '../services/authService';
import { ensureDatabase } from '../services/dbService';
import {
  approveJob,
  bulkDeleteJobs,
  bulkSetJobStatus,
  cloneJob,
  createJob,
  createSavedCollection,
  deleteJob,
  deleteSavedCollection,
  filterJobs,
  getJobById,
  requestJobChanges,
  setJobStatus,
  toggleJobInCollection,
  toggleSaveJob,
  updateJob,
} from '../services/jobService';
import {
  deleteNotification,
  getNotificationsForUser,
  getUnreadCountForUser,
  markAllNotificationsRead,
  markNotificationRead,
  syncDeadlineRemindersForSeeker,
} from '../services/notificationService';
import { getPosterForJob, regeneratePosterMetadata } from '../services/posterService';
import { updateSeekerProfile } from '../services/profileService';
import { submitContactInquiry } from '../services/settingsService';
import { shiftDateDays } from '../utils/format';
import { calculateProfileCompletion, getRecommendedJobs } from '../utils/match';
import { buildSampleResumePdfBytes } from '../utils/pdf';
import { getScannableApplyUrlStatus } from '../utils/validation';

describe('CareerConnect End-to-End Workflows & Security', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
    ensureDatabase();
  });

  it('TEST 1: Job Seeker registration, hashed passwords, admin notification, and sign-in', () => {
    const newSeeker = registerJobSeeker({
      fullName: 'Priyanka Rao',
      email: 'priyanka.rao@example.com',
      phone: '+91 98450 99887',
      password: 'Password123',
      confirmPassword: 'Password123',
      qualification: 'B.Tech / B.E.',
      skills: ['React', 'TypeScript', 'Node.js'],
      preferredCategory: 'Web Development',
      experienceLevel: 'Fresher (0-1 yrs)',
      location: 'Bengaluru, Karnataka',
    });

    expect(newSeeker.role).toBe('job_seeker');

    // Password must NOT be stored in plain text
    const rawDb = readDatabase()!;
    const storedUser = rawDb.users.find((u) => u.id === newSeeker.id)!;
    expect(storedUser.passwordHash).not.toBe('Password123');
    expect(storedUser.passwordHash.length).toBe(64);
    expect(storedUser.passwordSalt.length).toBeGreaterThanOrEqual(16);

    // Admin received new candidate notification
    const admin = rawDb.users.find((u) => u.role === 'admin')!;
    const adminNotifs = getNotificationsForUser(admin.id);
    expect(adminNotifs.some((n) => n.type === 'candidate_registered' && n.candidateName === 'Priyanka Rao')).toBe(true);

    // Duplicate email blocked
    expect(() =>
      registerJobSeeker({
        fullName: 'Duplicate User',
        email: 'priyanka.rao@example.com',
        phone: '+91 98450 11111',
        password: 'Password123',
        confirmPassword: 'Password123',
        qualification: 'MCA',
        skills: ['SQL'],
        preferredCategory: 'Data Analytics',
        experienceLevel: 'Fresher (0-1 yrs)',
        location: 'Pune',
      }),
    ).toThrow(/already exists/i);

    // Sign in succeeds as Job Seeker, fails if Admin tab enforced
    expect(() =>
      signIn({ email: 'priyanka.rao@example.com', password: 'Password123', expectedRole: 'admin' }),
    ).toThrow(/Administrator access/i);

    const logged = signIn({
      email: 'priyanka.rao@example.com',
      password: 'Password123',
      expectedRole: 'job_seeker',
    });
    expect(logged.id).toBe(newSeeker.id);
    expect(getCurrentUser()?.email).toBe('priyanka.rao@example.com');
  });

  it('TEST 2: Admin posts a job -> unique ID, auto-generated poster, and matching seeker alerts', () => {
    const admin = signIn({ email: DEMO_ADMIN_EMAIL, password: DEMO_ADMIN_HINT_PW, expectedRole: 'admin' });
    const beforeJobs = getPortalStats().totalJobs;

    const { job, poster, notifiedCount } = createJob(admin.id, {
      title: 'Staff React Engineer',
      companyName: 'Canopy Systems',
      category: 'Web Development',
      jobType: 'Full-Time',
      description: 'Lead frontend architecture for our real-time design system and collaborative planning tools.',
      requiredSkills: ['React', 'TypeScript', 'Tailwind CSS'],
      qualification: 'B.Tech / B.E.',
      experienceRequired: 'Senior (5+ yrs)',
      salary: '₹28 - 35 LPA',
      location: 'Bengaluru, Karnataka',
      workMode: 'Hybrid',
      openings: 2,
      deadline: shiftDateDays(20),
    });

    expect(job.id).toMatch(/^CC-JOB-\d{4}-/);
    expect(getPortalStats().totalJobs).toBe(beforeJobs + 1);
    expect(poster.jobId).toBe(job.id);
    expect(poster.version).toBe(1);
    expect(poster.shareCaption).toContain('Staff React Engineer');
    expect(notifiedCount).toBeGreaterThanOrEqual(1); // Ananya Sharma prefers Web Development

    const ananya = readDatabase()!.users.find((u) => u.email === 'ananya.sharma@careerconnect.local')!;
    expect(getNotificationsForUser(ananya.id).some((n) => n.relatedJobId === job.id)).toBe(true);

    // Regenerate poster increments version
    const regenerated = regeneratePosterMetadata(admin.id, job.id, 'charcoal', 'square');
    expect(regenerated.version).toBe(2);
    expect(regenerated.theme).toBe('charcoal');
    expect(regenerated.format).toBe('square');
  });

  it('TEST 3, 4, 5, 6: Apply -> Admin notified -> Accept & Reject notify respective seekers privately', () => {
    const admin = signIn({ email: DEMO_ADMIN_EMAIL, password: DEMO_ADMIN_HINT_PW, expectedRole: 'admin' });
    const { job } = createJob(admin.id, {
      title: 'Python Developer',
      companyName: 'Deccan FinLabs',
      category: 'Software Development',
      jobType: 'Full-Time',
      description: 'Build reliable backend APIs, scheduled workers, and payment settlement pipelines in Python.',
      requiredSkills: ['Python', 'SQL', 'Docker'],
      qualification: 'B.Tech / B.E.',
      experienceRequired: 'Junior (1-3 yrs)',
      salary: '₹10 - 14 LPA',
      location: 'Hyderabad, Telangana',
      workMode: 'Hybrid',
      openings: 2,
      deadline: shiftDateDays(15),
    });

    // Two distinct candidates apply
    const ananya = signIn({
      email: 'ananya.sharma@careerconnect.local',
      password: DEMO_SEEKER_HINT_PW,
      expectedRole: 'job_seeker',
    });
    const appA = submitApplication(ananya.id, {
      jobId: job.id,
      coverLetter: 'Excited to contribute strong Python and API engineering skills to Deccan FinLabs.',
    });
    expect(appA.id).toMatch(/^CC-APP-\d{4}-/);

    // Duplicate application blocked
    expect(() =>
      submitApplication(ananya.id, {
        jobId: job.id,
        coverLetter: 'Trying to submit a duplicate application for the same job.',
      }),
    ).toThrow(/already submitted/i);

    // Seeker receives confirmation notification
    expect(
      getNotificationsForUser(ananya.id).some(
        (n) => n.type === 'application_submitted' && n.message.includes('Python Developer'),
      ),
    ).toBe(true);

    // Admin received alert
    expect(
      getNotificationsForUser(admin.id).some(
        (n) => n.type === 'application_received' && n.relatedApplicationId === appA.id,
      ),
    ).toBe(true);

    // Second candidate applies
    const rohan = signIn({
      email: 'rohan.verma@careerconnect.local',
      password: DEMO_SEEKER_HINT_PW,
      expectedRole: 'job_seeker',
    });
    const appB = submitApplication(rohan.id, {
      jobId: job.id,
      coverLetter: 'Bringing SQL and Python automation experience to build dependable backend tooling.',
    });

    // Admin reviews and ACCEPTS Ananya, REJECTS Rohan
    updateApplicationStatus(admin.id, appA.id, 'Under Review', 'Initial screen cleared.');
    updateApplicationStatus(admin.id, appA.id, 'Accepted', 'Great interview performance!');
    addAdminRemark(admin.id, appA.id, 'Send onboarding letter on Monday.');
    updateApplicationStatus(admin.id, appB.id, 'Rejected', 'Role requires deeper backend API exposure.');

    // Verify Ananya's notifications (STRICTLY isolated from Rohan's rejection)
    const ananyaNotifs = getNotificationsForUser(ananya.id);
    expect(ananyaNotifs.some((n) => n.message.includes('Congratulations! Your application for Python Developer has been accepted.'))).toBe(true);
    expect(ananyaNotifs.some((n) => n.message.includes('rejected') && n.relatedApplicationId === appB.id)).toBe(false);

    // Verify Rohan's notifications (STRICTLY isolated from Ananya's acceptance)
    const rohanNotifs = getNotificationsForUser(rohan.id);
    expect(rohanNotifs.some((n) => n.message.includes('Your application for Python Developer has been rejected.'))).toBe(true);
    expect(rohanNotifs.some((n) => n.relatedApplicationId === appA.id)).toBe(false);
  });

  it('TEST 7 & 8: Admin edits/closes job, poster refreshes, closed/expired blocks applications, and data persists', () => {
    const admin = signIn({ email: DEMO_ADMIN_EMAIL, password: DEMO_ADMIN_HINT_PW, expectedRole: 'admin' });
    const { job } = createJob(admin.id, {
      title: 'Business Analyst Associate',
      companyName: 'Orbit Retail',
      category: 'Business Analyst',
      jobType: 'Full-Time',
      description: 'Support regional retail merchandising dashboards and quarterly demand planning.',
      requiredSkills: ['SQL', 'Excel', 'Power BI'],
      qualification: 'MBA',
      experienceRequired: 'Fresher (0-1 yrs)',
      salary: '₹6 - 8 LPA',
      location: 'Mumbai, Maharashtra',
      workMode: 'On-site',
      openings: 1,
      deadline: shiftDateDays(10),
    });

    const updated = updateJob(admin.id, job.id, {
      title: 'Business Analyst — Retail Growth',
      companyName: 'Orbit Retail',
      category: 'Business Analyst',
      jobType: 'Full-Time',
      description: 'Updated description covering merchandising KPIs and pricing elasticity experiments.',
      requiredSkills: ['SQL', 'Excel', 'Power BI', 'Tableau'],
      qualification: 'MBA',
      experienceRequired: 'Junior (1-3 yrs)',
      salary: '₹8 - 11 LPA',
      location: 'Mumbai, Maharashtra',
      workMode: 'Hybrid',
      openings: 2,
      deadline: shiftDateDays(12),
    });
    expect(updated.poster.version).toBe(2);
    expect(getPosterForJob(job.id)?.shareCaption).toContain('Business Analyst — Retail Growth');

    // Close the job and verify candidate cannot apply
    setJobStatus(admin.id, job.id, 'Closed');
    expect(getJobById(job.id)?.status).toBe('Closed');

    const meera = signIn({
      email: 'meera.nair@careerconnect.local',
      password: DEMO_SEEKER_HINT_PW,
      expectedRole: 'job_seeker',
    });
    expect(() =>
      submitApplication(meera.id, {
        jobId: job.id,
        coverLetter: 'Submitting application to a closed job should fail cleanly.',
      }),
    ).toThrow(/Closed/i);

    // Simulate reload by re-reading persisted database
    const reloaded = ensureDatabase();
    expect(reloaded.jobs.find((j) => j.id === job.id)?.title).toBe('Business Analyst — Retail Growth');

    // Delete job cleans poster
    deleteJob(admin.id, job.id);
    expect(getJobById(job.id)).toBeUndefined();
    expect(getPosterForJob(job.id)).toBeUndefined();
  });

  it('TEST 9: Role-based access control prevents job seekers from executing admin actions', () => {
    const ananya = signIn({
      email: 'ananya.sharma@careerconnect.local',
      password: DEMO_SEEKER_HINT_PW,
      expectedRole: 'job_seeker',
    });
    const admin = readDatabase()!.users.find((u) => u.role === 'admin')!;
    const sampleApp = getApplicationsForCandidate(ananya.id)[0];
    const sampleJob = ensureDatabase().jobs[0];

    expect(() =>
      createJob(ananya.id, {
        title: 'Unauthorized Job',
        companyName: 'Fake Co',
        category: 'Other Jobs',
        jobType: 'Full-Time',
        description: 'Job seekers must never be allowed to create job postings directly.',
        requiredSkills: ['Testing'],
        qualification: 'Any Graduate',
        experienceRequired: 'Fresher (0-1 yrs)',
        salary: '₹5 LPA',
        location: 'Remote',
        workMode: 'Remote',
        openings: 1,
        deadline: shiftDateDays(10),
      }),
    ).toThrow(/Administrator privileges/i);

    expect(() => updateApplicationStatus(ananya.id, sampleApp.id, 'Accepted')).toThrow(
      /Administrator privileges/i,
    );
    expect(() => deleteJob(ananya.id, sampleJob.id)).toThrow(/Administrator privileges/i);

    // Admin deactivates job seeker -> login blocked
    toggleUserActiveStatus(admin.id, ananya.id, false);
    signOut();
    expect(() =>
      signIn({ email: 'ananya.sharma@careerconnect.local', password: DEMO_SEEKER_HINT_PW }),
    ).toThrow(/deactivated/i);
  });

  it('TEST 10: Filtering, recommendations, deadline reminders, notifications, profile, CSV, and PDF bytes', () => {
    const db = ensureDatabase();
    const ananyaProfile = db.profiles.find((p) => p.email === 'ananya.sharma@careerconnect.local')!;

    // Search & filters
    const filtered = filterJobs(db.jobs, {
      category: 'Web Development',
      status: 'Active',
      search: 'React',
    });
    expect(filtered.length).toBeGreaterThanOrEqual(1);

    // Save / unsave toggle
    const savedState = toggleSaveJob(ananyaProfile.userId, 'CC-JOB-2026-1001');
    expect(savedState).toBe(true);

    // Profile completion & recommendations
    const completion = calculateProfileCompletion(ananyaProfile);
    expect(completion.percent).toBeGreaterThan(70);
    const recs = getRecommendedJobs(db.jobs, ananyaProfile);
    expect(recs.length).toBeGreaterThanOrEqual(1);
    expect(recs[0].score).toBeGreaterThanOrEqual(recs[recs.length - 1].score);

    // Deduplicated deadline reminders: already-applied job (1002) should NOT remind,
    // while saving an unapplied urgent job (1004, closes in 3 days) creates 1 reminder once.
    expect(syncDeadlineRemindersForSeeker(ananyaProfile.userId)).toBe(0);
    toggleSaveJob(ananyaProfile.userId, 'CC-JOB-2026-1004');
    const createdFirst = syncDeadlineRemindersForSeeker(ananyaProfile.userId);
    const createdSecond = syncDeadlineRemindersForSeeker(ananyaProfile.userId);
    expect(createdFirst).toBe(1);
    expect(createdSecond).toBe(0);

    // Profile update notifies admin
    updateSeekerProfile(ananyaProfile.userId, {
      ...ananyaProfile,
      headline: 'Senior Frontend Specialist',
    });
    const admin = db.users.find((u) => u.role === 'admin')!;
    expect(getNotificationsForUser(admin.id).some((n) => n.type === 'profile_updated')).toBe(true);

    // Notification mark read / mark all read / delete
    const firstNotif = getNotificationsForUser(admin.id)[0];
    markNotificationRead(admin.id, firstNotif.id);
    expect(getNotificationsForUser(admin.id).find((n) => n.id === firstNotif.id)?.isRead).toBe(true);
    markAllNotificationsRead(admin.id);
    expect(getUnreadCountForUser(admin.id)).toBe(0);
    deleteNotification(admin.id, firstNotif.id);
    expect(getNotificationsForUser(admin.id).some((n) => n.id === firstNotif.id)).toBe(false);

    // Contact inquiry
    const inquiry = submitContactInquiry({
      name: 'Neha Joshi',
      email: 'neha@campus.example',
      subject: 'Hiring Partnership',
      message: 'We would like to onboard our graduating computer science batch.',
    });
    expect(inquiry.id).toMatch(/^INQ-/);

    // Analytics & CSV export
    const report = computeAnalytics({ category: 'Data Analytics' });
    expect(report.totalApplicationsReceived).toBeGreaterThanOrEqual(1);
    const csv = buildApplicationsCsv(report.filteredApplications);
    expect(csv.startsWith('Application ID,Candidate Name')).toBe(true);

    // Valid PDF generation for sample resumes
    const pdfBytes = buildSampleResumePdfBytes({
      fullName: ananyaProfile.fullName,
      headline: ananyaProfile.headline,
      email: ananyaProfile.email,
      phone: ananyaProfile.phone,
      location: ananyaProfile.location,
      qualification: ananyaProfile.qualification,
      collegeName: ananyaProfile.collegeName,
      experienceLevel: ananyaProfile.experienceLevel,
      skills: ananyaProfile.skills,
      preferredCategories: ananyaProfile.preferredCategories,
      bio: ananyaProfile.bio,
    });
    const pdfHeader = new TextDecoder().decode(pdfBytes.slice(0, 8));
    expect(pdfHeader).toBe('%PDF-1.4');

    // Change password works
    changePassword(ananyaProfile.userId, DEMO_SEEKER_HINT_PW, 'NewPass999', 'NewPass999');
    expect(() =>
      signIn({ email: 'ananya.sharma@careerconnect.local', password: DEMO_SEEKER_HINT_PW }),
    ).toThrow();
    expect(
      signIn({ email: 'ananya.sharma@careerconnect.local', password: 'NewPass999' }).id,
    ).toBe(ananyaProfile.userId);
  });

  it('QR Poster URL guard omits broken localhost, 127.0.0.1, empty, and .example links', () => {
    expect(getScannableApplyUrlStatus('').scannable).toBe(false);
    expect(getScannableApplyUrlStatus('not-a-url').scannable).toBe(false);
    expect(getScannableApplyUrlStatus('http://localhost:5173/jobs/CC-JOB-2026-1001').scannable).toBe(false);
    expect(getScannableApplyUrlStatus('http://127.0.0.1:5173/jobs/CC-JOB-2026-1001').scannable).toBe(false);
    expect(getScannableApplyUrlStatus('https://careers.northstarfintech.example/frontend').scannable).toBe(false);
    expect(getScannableApplyUrlStatus('https://example.com/apply').scannable).toBe(false);

    const validPublic = getScannableApplyUrlStatus('https://forms.gle/abc123');
    expect(validPublic.scannable).toBe(true);
    expect(validPublic.isLan).toBe(false);

    const validLan = getScannableApplyUrlStatus('http://192.168.1.35:5173/jobs/CC-JOB-2026-1001');
    expect(validLan.scannable).toBe(true);
    expect(validLan.isLan).toBe(true);
  });

  it('Candidate can withdraw own Pending application, notifies admin, and blocks final statuses', () => {
    const ananya = signIn({
      email: 'ananya.sharma@careerconnect.local',
      password: DEMO_SEEKER_HINT_PW,
      expectedRole: 'job_seeker',
    });
    const admin = readDatabase()!.users.find((u) => u.role === 'admin')!;
    const myApps = getApplicationsForCandidate(ananya.id);
    const pendingApp = myApps.find((a) => a.status === 'Pending')!;
    const shortlistedApp = myApps.find((a) => a.status === 'Shortlisted')!;

    expect(() => withdrawApplication(ananya.id, shortlistedApp.id)).toThrow(/no longer be withdrawn/i);

    const removed = withdrawApplication(ananya.id, pendingApp.id, 'Accepted another offer');
    expect(removed.id).toBe(pendingApp.id);
    expect(getApplicationsForCandidate(ananya.id).some((a) => a.id === pendingApp.id)).toBe(false);
    expect(
      getNotificationsForUser(admin.id).some(
        (n) => n.title === 'Application Withdrawn' && n.relatedApplicationId === pendingApp.id,
      ),
    ).toBe(true);
  });

  it('Candidate can organize saved jobs into custom collections', () => {
    const ananya = signIn({
      email: 'ananya.sharma@careerconnect.local',
      password: DEMO_SEEKER_HINT_PW,
      expectedRole: 'job_seeker',
    });
    const col = createSavedCollection(ananya.id, 'Top Priority');
    expect(() => createSavedCollection(ananya.id, 'top priority')).toThrow(/already exists/i);
    expect(toggleJobInCollection(ananya.id, col.id, 'CC-JOB-2026-1002')).toBe(true);
    expect(
      readDatabase()!.profiles.find((p) => p.userId === ananya.id)?.savedCollections?.[0].jobIds,
    ).toContain('CC-JOB-2026-1002');
    deleteSavedCollection(ananya.id, col.id);
    expect(
      readDatabase()!.profiles.find((p) => p.userId === ananya.id)?.savedCollections,
    ).toHaveLength(0);
  });

  it('Admin can clone a job posting as an Inactive draft with its own poster', () => {
    const admin = signIn({ email: DEMO_ADMIN_EMAIL, password: DEMO_ADMIN_HINT_PW, expectedRole: 'admin' });
    const source = ensureDatabase().jobs[0];
    const { job: cloned, poster } = cloneJob(admin.id, source.id);

    expect(cloned.id).not.toBe(source.id);
    expect(cloned.status).toBe('Inactive');
    expect(cloned.title).toBe(`${source.title} (Copy)`);
    expect(poster.jobId).toBe(cloned.id);
    expect(getPosterForJob(cloned.id)?.id).toBe(poster.id);

    // Bulk status update and bulk delete
    const second = cloneJob(admin.id, source.id).job;
    expect(bulkSetJobStatus(admin.id, [cloned.id, second.id], 'Closed')).toBe(2);
    expect(getJobById(cloned.id)?.status).toBe('Closed');
    expect(bulkDeleteJobs(admin.id, [cloned.id, second.id])).toBe(2);
    expect(getJobById(cloned.id)).toBeUndefined();
    expect(getJobById(second.id)).toBeUndefined();

    // Approval workflow
    const draft = cloneJob(admin.id, source.id).job;
    const requested = requestJobChanges(admin.id, draft.id, 'Clarify shift hours.');
    expect(requested.approvalStatus).toBe('Changes Requested');
    expect(requested.status).toBe('Inactive');
    const approved = approveJob(admin.id, draft.id, 'Looks complete.');
    expect(approved.approvalStatus).toBe('Approved');
    expect(approved.status).toBe('Active');
  });
});
