import { readSession, writeSession } from '../data/storage';
import {
  ExperienceLevel,
  JobCategory,
  JobSeekerProfile,
  PublicUser,
  Session,
  User,
  UserRole,
} from '../types';
import { generateSalt, hashPassword, verifyPassword } from '../utils/crypto';
import { generateEntityId } from '../utils/id';
import {
  checkLoginRateLimit,
  recordFailedLoginAttempt,
  resetLoginRateLimit,
} from '../utils/rateLimit';
import {
  isValidEmail,
  isValidPhone,
  validatePasswordStrength,
} from '../utils/validation';

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
import { ensureDatabase, mutateDatabase, stripUserSecrets } from './dbService';
import { recordAuditLog } from './auditService';
import { appendNotification, notifyAdmins } from './notificationService';

export interface RegisterJobSeekerInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  qualification: string;
  skills: string[];
  preferredCategory: JobCategory;
  experienceLevel: ExperienceLevel;
  location: string;
}

export interface SignInInput {
  email: string;
  password: string;
  expectedRole?: UserRole;
}

export function getCurrentSession(): Session | null {
  const session = readSession();
  if (!session) return null;
  const createdMs = new Date(session.createdAt).getTime();
  if (Number.isNaN(createdMs) || Date.now() - createdMs > SESSION_TTL_MS) {
    writeSession(null);
    return null;
  }
  const db = ensureDatabase();
  const user = db.users.find((u) => u.id === session.userId);
  if (!user || !user.isActive || user.role !== session.role) {
    writeSession(null);
    return null;
  }
  return session;
}

export function getCurrentUser(): PublicUser | null {
  const session = getCurrentSession();
  if (!session) return null;
  const db = ensureDatabase();
  const user = db.users.find((u) => u.id === session.userId);
  return user ? stripUserSecrets(user) : null;
}

export function registerJobSeeker(input: RegisterJobSeekerInput): PublicUser {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const location = input.location.trim();
  const qualification = input.qualification.trim();

  if (fullName.length < 2) throw new Error('Please enter your full name.');
  if (!isValidEmail(email)) throw new Error('Please enter a valid email address.');
  if (!isValidPhone(phone)) throw new Error('Please enter a valid phone number (10–15 digits).');

  const pwError = validatePasswordStrength(input.password);
  if (pwError) throw new Error(pwError);
  if (input.password !== input.confirmPassword) {
    throw new Error('Password and Confirm Password do not match.');
  }
  if (!qualification) throw new Error('Please select your qualification.');
  if (!input.skills || input.skills.length === 0) {
    throw new Error('Please add at least one skill.');
  }
  if (!location) throw new Error('Please enter your location.');

  return mutateDatabase((db) => {
    const duplicate = db.users.some((u) => u.email.toLowerCase() === email);
    if (duplicate) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }

    const now = new Date().toISOString();
    const userId = generateEntityId('USR');
    const salt = generateSalt(12);
    const user: User = {
      id: userId,
      fullName,
      email,
      phone,
      role: 'job_seeker', // Strictly enforced: public signup can never create admin accounts
      passwordSalt: salt,
      passwordHash: hashPassword(input.password, salt),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const profile: JobSeekerProfile = {
      userId,
      fullName,
      email,
      phone,
      headline: `${input.preferredCategory} Candidate`,
      qualification,
      collegeName: '',
      skills: input.skills,
      experienceLevel: input.experienceLevel,
      experienceYears: input.experienceLevel.startsWith('Fresher') ? 0 : 1,
      location,
      preferredCategories: [input.preferredCategory],
      linkedinUrl: '',
      githubUrl: '',
      portfolioUrl: '',
      bio: '',
      savedJobIds: [],
      preferences: {
        jobAlerts: true,
        applicationUpdates: true,
        deadlineReminders: true,
        newCandidateAlerts: false,
      },
      updatedAt: now,
    };

    db.users.push(user);
    db.profiles.push(profile);

    notifyAdmins(db, {
      type: 'candidate_registered',
      title: 'New Job Seeker Registered',
      message: `${fullName} registered as a Job Seeker (Preferred: ${input.preferredCategory}).`,
      relatedCandidateId: userId,
      candidateName: fullName,
      actionUrl: '/admin/seekers',
    });

    appendNotification(db, {
      recipientId: userId,
      recipientRole: 'job_seeker',
      type: 'job_posted',
      title: 'Welcome to CareerConnect',
      message: `Your account is ready! Complete your profile and upload your PDF resume to stand out for ${input.preferredCategory} roles.`,
      actionUrl: '/seeker/profile',
    });

    return stripUserSecrets(user);
  });
}

export function signIn(input: SignInInput): PublicUser {
  const email = input.email.trim().toLowerCase();
  if (!isValidEmail(email)) throw new Error('Please enter a valid email address.');
  if (!input.password) throw new Error('Please enter your password.');

  const limit = checkLoginRateLimit(email);
  if (!limit.allowed) {
    throw new Error(
      `Too many failed sign-in attempts. Please wait ${limit.retryAfterSeconds}s and try again.`,
    );
  }

  const db = ensureDatabase();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(input.password, user.passwordSalt, user.passwordHash)) {
    recordFailedLoginAttempt(email);
    throw new Error('Invalid email or password.');
  }
  if (!user.isActive) {
    throw new Error(
      'Your account has been deactivated by an administrator. Please contact support.',
    );
  }
  if (input.expectedRole && user.role !== input.expectedRole) {
    recordFailedLoginAttempt(email);
    throw new Error(
      input.expectedRole === 'admin'
        ? 'This account does not have Administrator access.'
        : 'Please use the Administrator sign-in tab for admin accounts.',
    );
  }

  resetLoginRateLimit(email);

  const updated = mutateDatabase((draft) => {
    const target = draft.users.find((u) => u.id === user.id)!;
    target.lastLoginAt = new Date().toISOString();
    target.updatedAt = target.lastLoginAt;
    return stripUserSecrets(target);
  });

  writeSession({
    userId: updated.id,
    role: updated.role,
    createdAt: new Date().toISOString(),
  });

  return updated;
}

export function signOut(): void {
  writeSession(null);
}

export function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
): void {
  const pwError = validatePasswordStrength(newPassword);
  if (pwError) throw new Error(pwError);
  if (newPassword !== confirmPassword) {
    throw new Error('New password and confirmation do not match.');
  }

  mutateDatabase((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new Error('Account not found.');
    if (!verifyPassword(currentPassword, user.passwordSalt, user.passwordHash)) {
      throw new Error('Current password is incorrect.');
    }
    const newSalt = generateSalt(12);
    user.passwordSalt = newSalt;
    user.passwordHash = hashPassword(newPassword, newSalt);
    user.updatedAt = new Date().toISOString();
  });
}

export function toggleUserActiveStatus(
  adminUserId: string,
  targetUserId: string,
  isActive: boolean,
): void {
  mutateDatabase((db) => {
    const admin = db.users.find((u) => u.id === adminUserId);
    if (!admin || admin.role !== 'admin') {
      throw new Error('Administrator privileges are required.');
    }
    const target = db.users.find((u) => u.id === targetUserId);
    if (!target) throw new Error('User not found.');
    if (target.role === 'admin') {
      throw new Error('Administrator accounts cannot be deactivated here.');
    }
    target.isActive = isActive;
    target.updatedAt = new Date().toISOString();
    recordAuditLog(db, {
      actorId: admin.id,
      actorName: admin.fullName,
      action: 'user_status_changed',
      targetType: 'user',
      targetId: target.id,
      summary: `${isActive ? 'Activated' : 'Deactivated'} candidate account ${target.fullName}`,
    });
  });
}
