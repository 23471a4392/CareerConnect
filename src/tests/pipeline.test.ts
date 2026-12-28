import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_HINT_PW, DEMO_SEEKER_HINT_PW } from '../constants';
import { clearMemoryStorageForTests } from '../data/storage';
import { signIn } from '../services/authService';
import { ensureDatabase } from '../services/dbService';
import {
  buildInterviewsCsv,
  getInterviewsForCandidate,
  scheduleInterview,
  updateInterviewFeedback,
} from '../services/interviewService';
import { getNotificationsForUser } from '../services/notificationService';
import {
  buildOffersCsv,
  createOffer,
  getOffersForCandidate,
  respondToOffer,
  sendDraftOffer,
} from '../services/offerService';
import { shiftDateDays } from '../utils/format';

describe('interview scheduling and offer management', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
    ensureDatabase();
  });

  it('schedules interviews, saves feedback, issues offers, and records acceptance', () => {
    const admin = signIn({
      email: DEMO_ADMIN_EMAIL,
      password: DEMO_ADMIN_HINT_PW,
      expectedRole: 'admin',
    });
    const db = ensureDatabase();
    const app = db.applications.find((a) => a.status === 'Shortlisted')!;

    const interview = scheduleInterview(admin.id, {
      applicationId: app.id,
      round: 'System Design Round',
      scheduledAt: `${shiftDateDays(2)}T15:00`,
      mode: 'Video',
      meetingLink: 'https://meet.google.com/abc-defg-hij',
      interviewer: 'Priya Menon',
    });
    expect(getInterviewsForCandidate(app.candidateId)).toHaveLength(1);
    expect(
      getNotificationsForUser(app.candidateId).some((n) => n.title === 'Interview Scheduled'),
    ).toBe(true);

    const updated = updateInterviewFeedback(
      admin.id,
      interview.id,
      'Completed',
      'Clear component architecture reasoning.',
      5,
    );
    expect(updated.rating).toBe(5);
    expect(updated.status).toBe('Completed');

    // Draft offer hidden from candidate until sent
    const draft = createOffer(admin.id, {
      applicationId: app.id,
      compensation: '₹15 LPA',
      startDate: shiftDateDays(30),
      expiryDate: shiftDateDays(7),
      sendImmediately: false,
    });
    expect(getOffersForCandidate(app.candidateId)).toHaveLength(0);

    sendDraftOffer(admin.id, draft.id);
    expect(getOffersForCandidate(app.candidateId)).toHaveLength(1);

    const ananya = signIn({
      email: app.candidateEmail,
      password: DEMO_SEEKER_HINT_PW,
      expectedRole: 'job_seeker',
    });
    const accepted = respondToOffer(ananya.id, draft.id, 'Accepted');
    expect(accepted.status).toBe('Accepted');
    expect(
      getNotificationsForUser(admin.id).some((n) => n.title === 'Offer Accepted'),
    ).toBe(true);

    const intCsv = buildInterviewsCsv([updated]).split('\n');
    expect(intCsv[0]).toContain('Interview ID,Application ID,Candidate');
    expect(intCsv).toHaveLength(2);

    const offerCsv = buildOffersCsv([accepted]).split('\n');
    expect(offerCsv[0]).toContain('Offer ID,Application ID,Candidate');
    expect(offerCsv).toHaveLength(2);
  });
});
