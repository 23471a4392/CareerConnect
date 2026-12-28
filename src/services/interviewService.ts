import { Interview, InterviewMode, InterviewStatus } from '../types';
import { escapeCsvCell } from '../utils/format';
import { generateEntityId } from '../utils/id';
import { isValidOptionalUrl } from '../utils/validation';
import { assertAdmin, ensureDatabase, mutateDatabase } from './dbService';
import { appendNotification } from './notificationService';

export interface ScheduleInterviewInput {
  applicationId: string;
  round: string;
  scheduledAt: string;
  mode: InterviewMode;
  meetingLink?: string;
  interviewer: string;
}

export function getAllInterviews(): Interview[] {
  const db = ensureDatabase();
  return [...(db.interviews || [])].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
}

export function getInterviewsForCandidate(candidateId: string): Interview[] {
  return getAllInterviews().filter((i) => i.candidateId === candidateId);
}

export function scheduleInterview(adminUserId: string, input: ScheduleInterviewInput): Interview {
  if (!input.round.trim()) throw new Error('Interview round name is required.');
  if (!input.scheduledAt) throw new Error('Interview date & time is required.');
  if (!input.interviewer.trim()) throw new Error('Interviewer name is required.');
  if (input.meetingLink && !isValidOptionalUrl(input.meetingLink)) {
    throw new Error('Meeting link must start with http:// or https://');
  }

  return mutateDatabase((db) => {
    assertAdmin(db, adminUserId);
    const app = db.applications.find((a) => a.id === input.applicationId);
    if (!app) throw new Error('Application not found.');

    const list = db.interviews ?? (db.interviews = []);
    const now = new Date().toISOString();
    const interview: Interview = {
      id: generateEntityId('INT'),
      applicationId: app.id,
      candidateId: app.candidateId,
      candidateName: app.candidateName,
      jobTitle: app.jobTitle,
      companyName: app.companyName,
      round: input.round.trim(),
      scheduledAt: input.scheduledAt,
      mode: input.mode,
      meetingLink: input.meetingLink?.trim() || '',
      interviewer: input.interviewer.trim(),
      status: 'Scheduled',
      feedback: '',
      createdAt: now,
      updatedAt: now,
    };
    list.unshift(interview);

    appendNotification(db, {
      recipientId: app.candidateId,
      recipientRole: 'job_seeker',
      type: 'status_updated',
      title: 'Interview Scheduled',
      message: `${interview.round} scheduled for ${app.jobTitle} (${interview.mode}) with ${interview.interviewer}.`,
      relatedApplicationId: app.id,
      relatedJobId: app.jobId,
      appliedJob: app.jobTitle,
      actionUrl: '/seeker/interviews',
    });

    return { ...interview };
  });
}

export function updateInterviewFeedback(
  adminUserId: string,
  interviewId: string,
  status: InterviewStatus,
  feedback: string,
  rating?: number,
): Interview {
  return mutateDatabase((db) => {
    assertAdmin(db, adminUserId);
    const item = db.interviews?.find((i) => i.id === interviewId);
    if (!item) throw new Error('Interview record not found.');

    item.status = status;
    item.feedback = feedback.trim();
    if (rating !== undefined) {
      item.rating = Math.min(5, Math.max(1, Math.round(rating)));
    }
    item.updatedAt = new Date().toISOString();

    if (status === 'Cancelled') {
      appendNotification(db, {
        recipientId: item.candidateId,
        recipientRole: 'job_seeker',
        type: 'status_updated',
        title: 'Interview Cancelled',
        message: `Your ${item.round} for ${item.jobTitle} was cancelled.`,
        relatedApplicationId: item.applicationId,
        appliedJob: item.jobTitle,
        actionUrl: '/seeker/interviews',
      });
    }

    return { ...item };
  });
}

export function buildInterviewsCsv(interviews: Interview[]): string {
  const headers = [
    'Interview ID',
    'Application ID',
    'Candidate',
    'Job Title',
    'Company',
    'Round',
    'Scheduled At',
    'Mode',
    'Interviewer',
    'Status',
    'Rating',
  ];
  const rows = interviews.map((i) =>
    [
      i.id,
      i.applicationId,
      i.candidateName,
      i.jobTitle,
      i.companyName,
      i.round,
      i.scheduledAt,
      i.mode,
      i.interviewer,
      i.status,
      i.rating ?? '',
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}
