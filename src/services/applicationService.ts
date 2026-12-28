import { AdminRemark, Application, ApplicationStatus, ResumeFileMeta } from '../types';
import { isDeadlinePassed } from '../utils/format';
import { generateApplicationId, generateEntityId } from '../utils/id';
import { matchJobToProfile } from '../utils/match';
import { assertAdmin, assertJobSeeker, ensureDatabase, mutateDatabase } from './dbService';
import { recordAuditLog } from './auditService';
import { appendNotification, notifyAdmins } from './notificationService';

export interface SubmitApplicationInput {
  jobId: string;
  resume?: ResumeFileMeta;
  coverLetter: string;
  additionalMessage?: string;
}

export function getAllApplications(): Application[] {
  const db = ensureDatabase();
  return [...db.applications].sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
}

export function getApplicationsForCandidate(candidateId: string): Application[] {
  const db = ensureDatabase();
  return db.applications
    .filter((a) => a.candidateId === candidateId)
    .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
}

export function getApplicationById(applicationId: string): Application | undefined {
  const db = ensureDatabase();
  return db.applications.find((a) => a.id === applicationId);
}

export function getRemarksForApplication(applicationId: string): AdminRemark[] {
  const db = ensureDatabase();
  return db.remarks
    .filter((r) => r.applicationId === applicationId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function hasCandidateApplied(candidateId: string, jobId: string): boolean {
  const db = ensureDatabase();
  return db.applications.some((a) => a.candidateId === candidateId && a.jobId === jobId);
}

export function submitApplication(
  seekerUserId: string,
  input: SubmitApplicationInput,
): Application {
  if (input.coverLetter.trim().length < 15) {
    throw new Error('Please write a brief cover letter (at least 15 characters).');
  }

  return mutateDatabase((db) => {
    const user = assertJobSeeker(db, seekerUserId);
    const profile = db.profiles.find((p) => p.userId === seekerUserId);
    if (!profile) throw new Error('Please complete your profile before applying.');

    const job = db.jobs.find((j) => j.id === input.jobId);
    if (!job) throw new Error('This job posting could not be found.');

    if (job.status !== 'Active') {
      throw new Error(`Applications are closed because this job is currently ${job.status}.`);
    }
    if (isDeadlinePassed(job.deadline)) {
      job.status = 'Expired';
      throw new Error('The application deadline for this job has passed.');
    }

    const duplicate = db.applications.some(
      (a) => a.jobId === job.id && a.candidateId === seekerUserId,
    );
    if (duplicate) {
      throw new Error('You have already submitted an application for this job.');
    }

    const chosenResume = input.resume || profile.resume;
    if (!chosenResume) {
      throw new Error('Please attach a PDF resume or upload one in My Profile first.');
    }

    const now = new Date().toISOString();
    const existingIds = new Set(db.applications.map((a) => a.id));
    const applicationId = generateApplicationId(existingIds);

    const threshold = Math.min(100, Math.max(0, Number(db.settings.autoShortlistMinMatchPct) || 0));
    const fit = threshold > 0 ? matchJobToProfile(job, profile) : null;
    const autoShortlisted = Boolean(fit && fit.score >= threshold);

    const statusHistory: Application['statusHistory'] = [
      {
        status: 'Pending',
        note: 'Application submitted via CareerConnect.',
        updatedBy: profile.fullName || user.fullName,
        updatedAt: now,
      },
    ];
    if (autoShortlisted && fit) {
      statusHistory.push({
        status: 'Shortlisted',
        note: `Auto-shortlisted by workflow rule (profile fit ${fit.score}% >= ${threshold}%).`,
        updatedBy: 'CareerConnect Automation',
        updatedAt: now,
      });
    }

    const application: Application = {
      id: applicationId,
      jobId: job.id,
      jobTitle: job.title,
      companyName: job.companyName,
      jobCategory: job.category,
      candidateId: seekerUserId,
      candidateName: profile.fullName || user.fullName,
      candidateEmail: profile.email || user.email,
      candidatePhone: profile.phone || user.phone,
      candidateQualification: profile.qualification,
      candidateLocation: profile.location,
      candidateSkills: [...profile.skills],
      resume: chosenResume,
      coverLetter: input.coverLetter.trim(),
      additionalMessage: input.additionalMessage?.trim() || '',
      status: autoShortlisted ? 'Shortlisted' : 'Pending',
      statusHistory,
      appliedAt: now,
      updatedAt: now,
    };

    db.applications.unshift(application);

    if (autoShortlisted && fit) {
      recordAuditLog(db, {
        actorId: 'system-automation',
        actorName: 'CareerConnect Automation',
        action: 'application_status_changed',
        targetType: 'application',
        targetId: applicationId,
        summary: `Auto-shortlisted ${application.candidateName}'s application (${job.title}) at ${fit.score}% match`,
      });
    }

    // Workflow 1: Notify ALL active admins immediately
    notifyAdmins(db, {
      type: 'application_received',
      title: autoShortlisted ? 'New Application (Auto-Shortlisted)' : 'New Application Received',
      message: autoShortlisted && fit
        ? `${application.candidateName} applied for ${job.title} (${applicationId}) and was auto-shortlisted (${fit.score}% match).`
        : `${application.candidateName} applied for ${job.title} (${applicationId}).`,
      relatedJobId: job.id,
      relatedApplicationId: applicationId,
      relatedCandidateId: seekerUserId,
      candidateName: application.candidateName,
      appliedJob: job.title,
      actionUrl: `/admin/applications?id=${applicationId}`,
    });

    // Workflow 1: Confirmation notification strictly to this job seeker
    if (profile.preferences.applicationUpdates) {
      const customAck = (db.settings.autoAckMessage || '').trim();
      appendNotification(db, {
        recipientId: seekerUserId,
        recipientRole: 'job_seeker',
        type: 'application_submitted',
        title: 'Application Submitted',
        message: customAck
          ? `Your application for ${job.title} has been successfully submitted. ${customAck}`
          : `Your application for ${job.title} has been successfully submitted.`,
        relatedJobId: job.id,
        relatedApplicationId: applicationId,
        candidateName: application.candidateName,
        appliedJob: job.title,
        actionUrl: `/seeker/applications?id=${applicationId}`,
      });

      if (autoShortlisted && fit) {
        appendNotification(db, {
          recipientId: seekerUserId,
          recipientRole: 'job_seeker',
          type: 'status_updated',
          title: 'Application Shortlisted',
          message: `Congratulations! Your application for ${job.title} has been shortlisted (${fit.score}% profile match).`,
          relatedJobId: job.id,
          relatedApplicationId: applicationId,
          candidateName: application.candidateName,
          appliedJob: job.title,
          actionUrl: `/seeker/applications?id=${applicationId}`,
        });
      }
    }

    return { ...application };
  });
}

function buildStatusNotification(
  status: ApplicationStatus,
  jobTitle: string,
): { title: string; message: string } {
  switch (status) {
    case 'Under Review':
      return {
        title: 'Application Under Review',
        message: `Your application for ${jobTitle} is currently under review.`,
      };
    case 'Shortlisted':
      return {
        title: 'Application Shortlisted',
        message: `Congratulations! Your application for ${jobTitle} has been shortlisted.`,
      };
    case 'Accepted':
      return {
        title: 'Application Accepted',
        message: `Congratulations! Your application for ${jobTitle} has been accepted.`,
      };
    case 'Rejected':
      return {
        title: 'Application Update',
        message: `Your application for ${jobTitle} has been rejected.`,
      };
    case 'Pending':
    default:
      return {
        title: 'Application Status Updated',
        message: `Your application for ${jobTitle} has been moved to Pending.`,
      };
  }
}

export function updateApplicationStatus(
  adminUserId: string,
  applicationId: string,
  newStatus: ApplicationStatus,
  remarkText?: string,
): Application {
  return mutateDatabase((db) => {
    const admin = assertAdmin(db, adminUserId);
    const app = db.applications.find((a) => a.id === applicationId);
    if (!app) throw new Error('Application not found.');

    const now = new Date().toISOString();
    const cleanedRemark = (remarkText || '').trim();
    const statusChanged = app.status !== newStatus;

    app.status = newStatus;
    app.updatedAt = now;

    if (statusChanged || cleanedRemark) {
      app.statusHistory.push({
        status: newStatus,
        note: cleanedRemark || `Status changed to ${newStatus}.`,
        updatedBy: admin.fullName,
        updatedAt: now,
      });
      recordAuditLog(db, {
        actorId: admin.id,
        actorName: admin.fullName,
        action: statusChanged ? 'application_status_changed' : 'application_remark_added',
        targetType: 'application',
        targetId: app.id,
        summary: statusChanged
          ? `Set ${app.candidateName}'s application (${app.jobTitle}) to ${newStatus}`
          : `Added remark on ${app.candidateName}'s application (${app.jobTitle})`,
      });
    }

    if (cleanedRemark) {
      db.remarks.unshift({
        id: generateEntityId('RMK'),
        applicationId: app.id,
        authorId: admin.id,
        authorName: admin.fullName,
        text: cleanedRemark,
        statusAtTime: newStatus,
        createdAt: now,
      });
    }

    // Automatically notify the respective job seeker whenever status changes
    const seekerProfile = db.profiles.find((p) => p.userId === app.candidateId);
    const wantsAlerts = seekerProfile ? seekerProfile.preferences.applicationUpdates : true;
    if (statusChanged && wantsAlerts) {
      const { title, message } = buildStatusNotification(newStatus, app.jobTitle);
      appendNotification(db, {
        recipientId: app.candidateId,
        recipientRole: 'job_seeker',
        type: 'status_updated',
        title,
        message: cleanedRemark ? `${message} Remark: ${cleanedRemark}` : message,
        relatedJobId: app.jobId,
        relatedApplicationId: app.id,
        candidateName: app.candidateName,
        appliedJob: app.jobTitle,
        actionUrl: `/seeker/applications?id=${app.id}`,
      });
    }

    return { ...app };
  });
}

export function addAdminRemark(
  adminUserId: string,
  applicationId: string,
  text: string,
): AdminRemark {
  const cleaned = text.trim();
  if (!cleaned) throw new Error('Please enter a remark before saving.');

  return mutateDatabase((db) => {
    const admin = assertAdmin(db, adminUserId);
    const app = db.applications.find((a) => a.id === applicationId);
    if (!app) throw new Error('Application not found.');

    const remark: AdminRemark = {
      id: generateEntityId('RMK'),
      applicationId: app.id,
      authorId: admin.id,
      authorName: admin.fullName,
      text: cleaned,
      statusAtTime: app.status,
      createdAt: new Date().toISOString(),
    };
    db.remarks.unshift(remark);
    app.updatedAt = remark.createdAt;
    return remark;
  });
}

export function withdrawApplication(
  seekerUserId: string,
  applicationId: string,
  reason?: string,
): Application {
  return mutateDatabase((db) => {
    const user = assertJobSeeker(db, seekerUserId);
    const idx = db.applications.findIndex((a) => a.id === applicationId);
    if (idx === -1) throw new Error('Application not found.');
    const app = db.applications[idx];

    if (app.candidateId !== seekerUserId) {
      throw new Error('You can only withdraw your own applications.');
    }
    if (app.status !== 'Pending' && app.status !== 'Under Review') {
      throw new Error(
        `Applications in "${app.status}" status can no longer be withdrawn.`,
      );
    }

    db.applications.splice(idx, 1);
    db.remarks = db.remarks.filter((r) => r.applicationId !== applicationId);

    const cleanedReason = (reason || '').trim();
    notifyAdmins(db, {
      type: 'status_updated',
      title: 'Application Withdrawn',
      message: cleanedReason
        ? `${user.fullName} withdrew their application for ${app.jobTitle} (${app.id}). Reason: ${cleanedReason}`
        : `${user.fullName} withdrew their application for ${app.jobTitle} (${app.id}).`,
      relatedJobId: app.jobId,
      relatedApplicationId: app.id,
      relatedCandidateId: seekerUserId,
      candidateName: user.fullName,
      appliedJob: app.jobTitle,
      actionUrl: '/admin/applications',
    });

    return { ...app };
  });
}
