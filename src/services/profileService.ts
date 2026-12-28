import {
  ExperienceLevel,
  JobCategory,
  JobSeekerProfile,
  NotificationPreferences,
  ResumeFileMeta,
} from '../types';
import { isValidOptionalUrl, isValidPhone } from '../utils/validation';
import { recordAuditLog } from './auditService';
import { assertAdmin, assertJobSeeker, ensureDatabase, mutateDatabase } from './dbService';
import { appendNotification, notifyAdmins } from './notificationService';

export interface ProfileUpdateInput {
  fullName: string;
  phone: string;
  headline: string;
  qualification: string;
  collegeName: string;
  skills: string[];
  experienceLevel: ExperienceLevel;
  experienceYears: number;
  location: string;
  preferredCategories: JobCategory[];
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  bio: string;
  photoBlobId?: string;
  resume?: ResumeFileMeta;
}

export function getProfileByUserId(userId: string): JobSeekerProfile | undefined {
  const db = ensureDatabase();
  return db.profiles.find((p) => p.userId === userId);
}

export function getAllSeekersWithUsers() {
  const db = ensureDatabase();
  return db.users
    .filter((u) => u.role === 'job_seeker')
    .map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      phone: u.phone,
      isActive: u.isActive,
      createdAt: u.createdAt,
      lastLoginAt: u.lastLoginAt,
      profile: db.profiles.find((p) => p.userId === u.id),
      applicationsCount: db.applications.filter((a) => a.candidateId === u.id).length,
      acceptedCount: db.applications.filter(
        (a) => a.candidateId === u.id && a.status === 'Accepted',
      ).length,
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function updateSeekerProfile(
  seekerUserId: string,
  input: ProfileUpdateInput,
): JobSeekerProfile {
  if (input.fullName.trim().length < 2) throw new Error('Full name is required.');
  if (!isValidPhone(input.phone)) throw new Error('Please enter a valid phone number.');
  if (!input.qualification.trim()) throw new Error('Qualification is required.');
  if (!input.location.trim()) throw new Error('Location is required.');
  if (input.preferredCategories.length === 0) {
    throw new Error('Select at least one preferred job category.');
  }
  if (!isValidOptionalUrl(input.linkedinUrl)) {
    throw new Error('LinkedIn URL must start with http:// or https://');
  }
  if (!isValidOptionalUrl(input.githubUrl)) {
    throw new Error('GitHub URL must start with http:// or https://');
  }
  if (!isValidOptionalUrl(input.portfolioUrl)) {
    throw new Error('Portfolio URL must start with http:// or https://');
  }

  return mutateDatabase((db) => {
    const user = assertJobSeeker(db, seekerUserId);
    const profile = db.profiles.find((p) => p.userId === seekerUserId);
    if (!profile) throw new Error('Candidate profile not found.');

    const now = new Date().toISOString();
    user.fullName = input.fullName.trim();
    user.phone = input.phone.trim();
    user.updatedAt = now;

    profile.fullName = input.fullName.trim();
    profile.phone = input.phone.trim();
    profile.headline = input.headline.trim();
    profile.qualification = input.qualification.trim();
    profile.collegeName = input.collegeName.trim();
    profile.skills = input.skills;
    profile.experienceLevel = input.experienceLevel;
    profile.experienceYears = Math.max(0, Number(input.experienceYears) || 0);
    profile.location = input.location.trim();
    profile.preferredCategories = input.preferredCategories;
    profile.linkedinUrl = input.linkedinUrl.trim();
    profile.githubUrl = input.githubUrl.trim();
    profile.portfolioUrl = input.portfolioUrl.trim();
    profile.bio = input.bio.trim();
    if (input.photoBlobId !== undefined) profile.photoBlobId = input.photoBlobId;
    if (input.resume !== undefined) profile.resume = input.resume;
    profile.updatedAt = now;

    notifyAdmins(db, {
      type: 'profile_updated',
      title: 'Candidate Profile Updated',
      message: `${profile.fullName} updated their profile (${profile.qualification}, ${profile.skills.slice(0, 3).join(', ')}).`,
      relatedCandidateId: seekerUserId,
      candidateName: profile.fullName,
      actionUrl: '/admin/seekers',
    });

    return { ...profile };
  });
}

export function updateSeekerPreferences(
  seekerUserId: string,
  preferences: NotificationPreferences,
): void {
  mutateDatabase((db) => {
    assertJobSeeker(db, seekerUserId);
    const profile = db.profiles.find((p) => p.userId === seekerUserId);
    if (!profile) throw new Error('Candidate profile not found.');
    profile.preferences = { ...preferences };
    profile.updatedAt = new Date().toISOString();
  });
}

export function setSeekerVerification(
  adminUserId: string,
  seekerUserId: string,
  verified: boolean,
): JobSeekerProfile {
  return mutateDatabase((db) => {
    const admin = assertAdmin(db, adminUserId);
    const profile = db.profiles.find((p) => p.userId === seekerUserId);
    if (!profile) throw new Error('Candidate profile not found.');

    const now = new Date().toISOString();
    profile.isVerified = verified;
    profile.verifiedAt = verified ? now : undefined;
    profile.updatedAt = now;

    recordAuditLog(db, {
      actorId: admin.id,
      actorName: admin.fullName,
      action: 'user_status_changed',
      targetType: 'user',
      targetId: seekerUserId,
      summary: verified
        ? `Marked candidate "${profile.fullName}" profile as Verified`
        : `Removed Verified badge from candidate "${profile.fullName}"`,
    });

    if (verified) {
      appendNotification(db, {
        recipientId: seekerUserId,
        recipientRole: 'job_seeker',
        type: 'profile_updated',
        title: 'Profile Verified',
        message: 'Your CareerConnect candidate profile has been verified by the recruitment administrator.',
        actionUrl: '/seeker/profile',
      });
    }

    return { ...profile };
  });
}
