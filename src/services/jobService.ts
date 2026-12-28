import { buildPosterCaption } from '../data/seed';
import {
  ExperienceLevel,
  Job,
  JobCategory,
  JobFilters,
  JobPoster,
  JobStatus,
  JobType,
  SavedJobCollection,
  WorkMode,
} from '../types';
import { isDeadlinePassed, parseSalaryToAnnualInr } from '../utils/format';
import { generateEntityId, generateJobId } from '../utils/id';
import { isValidOptionalUrl } from '../utils/validation';
import { assertAdmin, assertJobSeeker, ensureDatabase, getOriginUrl, mutateDatabase } from './dbService';
import { recordAuditLog } from './auditService';
import { appendNotification } from './notificationService';

export interface JobInput {
  title: string;
  companyName: string;
  companyLogoBlobId?: string;
  companyLogoUrl?: string;
  category: JobCategory;
  jobType: JobType;
  description: string;
  requiredSkills: string[];
  qualification: string;
  experienceRequired: ExperienceLevel;
  salary: string;
  location: string;
  workMode: WorkMode;
  openings: number;
  deadline: string;
  applicationUrl?: string;
  additionalInstructions?: string;
  status?: JobStatus;
}

function validateJobInput(input: JobInput): void {
  if (input.title.trim().length < 3) throw new Error('Job title must be at least 3 characters.');
  if (input.companyName.trim().length < 2) throw new Error('Company name is required.');
  if (input.description.trim().length < 20) {
    throw new Error('Please enter a meaningful job description (at least 20 characters).');
  }
  if (!input.requiredSkills || input.requiredSkills.length === 0) {
    throw new Error('Please specify at least one required skill.');
  }
  if (!input.qualification.trim()) throw new Error('Qualification is required.');
  if (!input.salary.trim()) throw new Error('Salary / Stipend is required.');
  if (!input.location.trim()) throw new Error('Job location is required.');
  if (!Number.isFinite(input.openings) || input.openings < 1) {
    throw new Error('Number of openings must be at least 1.');
  }
  if (!input.deadline) throw new Error('Application deadline is required.');
  if (input.applicationUrl && !isValidOptionalUrl(input.applicationUrl)) {
    throw new Error('Application URL must start with http:// or https://');
  }
  if (input.companyLogoUrl && !isValidOptionalUrl(input.companyLogoUrl)) {
    throw new Error('Company Logo URL must start with http:// or https://');
  }
}

export function getAllJobs(): Job[] {
  const db = ensureDatabase();
  return [...db.jobs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getJobById(jobId: string): Job | undefined {
  const db = ensureDatabase();
  return db.jobs.find((j) => j.id === jobId);
}

export function filterJobs(jobs: Job[], filters: JobFilters): Job[] {
  const q = (filters.search || '').trim().toLowerCase();
  const loc = (filters.location || '').trim().toLowerCase();
  const minSalary = filters.minSalaryLpa ? filters.minSalaryLpa * 100000 : 0;

  const filtered = jobs.filter((job) => {
    if (filters.status && filters.status !== 'All' && job.status !== filters.status) return false;
    if (filters.category && filters.category !== 'All' && job.category !== filters.category) {
      return false;
    }
    if (filters.jobType && filters.jobType !== 'All' && job.jobType !== filters.jobType) {
      return false;
    }
    if (filters.workMode && filters.workMode !== 'All' && job.workMode !== filters.workMode) {
      return false;
    }
    if (
      filters.experience &&
      filters.experience !== 'All' &&
      job.experienceRequired !== filters.experience
    ) {
      return false;
    }
    if (loc && !job.location.toLowerCase().includes(loc)) return false;
    if (minSalary > 0 && job.salaryMinAnnualInr < minSalary) return false;
    if (q) {
      const hay = [
        job.id,
        job.title,
        job.companyName,
        job.category,
        job.jobType,
        job.location,
        job.qualification,
        job.description,
        ...job.requiredSkills,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  switch (filters.sortBy) {
    case 'deadline':
      return filtered.sort((a, b) => a.deadline.localeCompare(b.deadline));
    case 'salary_desc':
      return filtered.sort((a, b) => b.salaryMinAnnualInr - a.salaryMinAnnualInr);
    case 'title':
      return filtered.sort((a, b) => a.title.localeCompare(b.title));
    case 'latest':
    default:
      return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

export function createJob(
  adminUserId: string,
  input: JobInput,
): { job: Job; poster: JobPoster; notifiedCount: number } {
  validateJobInput(input);

  return mutateDatabase((db) => {
    const admin = assertAdmin(db, adminUserId);
    const now = new Date().toISOString();
    const existingIds = new Set(db.jobs.map((j) => j.id));
    const jobId = generateJobId(existingIds);
    const computedStatus: JobStatus =
      input.status || (isDeadlinePassed(input.deadline) ? 'Expired' : 'Active');

    const job: Job = {
      id: jobId,
      title: input.title.trim(),
      companyName: input.companyName.trim(),
      companyLogoBlobId: input.companyLogoBlobId,
      companyLogoUrl: input.companyLogoUrl?.trim() || '',
      category: input.category,
      jobType: input.jobType,
      description: input.description.trim(),
      requiredSkills: input.requiredSkills,
      qualification: input.qualification.trim(),
      experienceRequired: input.experienceRequired,
      salary: input.salary.trim(),
      salaryMinAnnualInr: parseSalaryToAnnualInr(input.salary),
      location: input.location.trim(),
      workMode: input.workMode,
      openings: Math.round(input.openings),
      deadline: input.deadline,
      applicationUrl: input.applicationUrl?.trim() || '',
      additionalInstructions: input.additionalInstructions?.trim() || '',
      status: computedStatus,
      createdBy: adminUserId,
      createdAt: now,
      updatedAt: now,
    };

    db.jobs.unshift(job);
    recordAuditLog(db, {
      actorId: admin.id,
      actorName: admin.fullName,
      action: 'job_created',
      targetType: 'job',
      targetId: job.id,
      summary: `Posted "${job.title}" at ${job.companyName} (${job.status})`,
    });

    const targetUrl = job.applicationUrl || `${getOriginUrl()}/jobs/${job.id}`;
    const poster: JobPoster = {
      id: `PST-${job.id}`,
      jobId: job.id,
      theme: db.settings.defaultPosterTheme || 'emerald',
      format: db.settings.defaultPosterFormat || 'portrait',
      targetUrl,
      shareCaption: buildPosterCaption(job, targetUrl),
      version: 1,
      generatedAt: now,
      updatedAt: now,
    };
    db.posters.unshift(poster);

    // Notify job seekers whose preferred categories match the new job
    let notifiedCount = 0;
    if (job.status === 'Active') {
      for (const profile of db.profiles) {
        const user = db.users.find((u) => u.id === profile.userId);
        if (!user || !user.isActive || user.role !== 'job_seeker') continue;
        if (!profile.preferences.jobAlerts) continue;
        if (!profile.preferredCategories.includes(job.category)) continue;
        appendNotification(db, {
          recipientId: user.id,
          recipientRole: 'job_seeker',
          type: 'job_posted',
          title: 'New Job in Your Category',
          message: `${job.title} at ${job.companyName} (${job.category}) is now open for applications.`,
          relatedJobId: job.id,
          appliedJob: job.title,
          actionUrl: `/seeker/jobs/${job.id}`,
        });
        notifiedCount++;
      }
    }

    return { job, poster, notifiedCount };
  });
}

export function updateJob(
  adminUserId: string,
  jobId: string,
  input: JobInput,
): { job: Job; poster: JobPoster } {
  validateJobInput(input);

  return mutateDatabase((db) => {
    assertAdmin(db, adminUserId);
    const job = db.jobs.find((j) => j.id === jobId);
    if (!job) throw new Error('Job posting not found.');

    const now = new Date().toISOString();
    let nextStatus = input.status ?? job.status;
    if (nextStatus === 'Active' && isDeadlinePassed(input.deadline) && db.settings.autoExpireJobs) {
      nextStatus = 'Expired';
    }

    job.title = input.title.trim();
    job.companyName = input.companyName.trim();
    if (input.companyLogoBlobId !== undefined) job.companyLogoBlobId = input.companyLogoBlobId;
    job.companyLogoUrl = input.companyLogoUrl?.trim() || '';
    job.category = input.category;
    job.jobType = input.jobType;
    job.description = input.description.trim();
    job.requiredSkills = input.requiredSkills;
    job.qualification = input.qualification.trim();
    job.experienceRequired = input.experienceRequired;
    job.salary = input.salary.trim();
    job.salaryMinAnnualInr = parseSalaryToAnnualInr(input.salary);
    job.location = input.location.trim();
    job.workMode = input.workMode;
    job.openings = Math.round(input.openings);
    job.deadline = input.deadline;
    job.applicationUrl = input.applicationUrl?.trim() || '';
    job.additionalInstructions = input.additionalInstructions?.trim() || '';
    job.status = nextStatus;
    job.updatedAt = now;

    // Keep linked applications' snapshot titles/categories in sync
    for (const app of db.applications) {
      if (app.jobId === job.id) {
        app.jobTitle = job.title;
        app.companyName = job.companyName;
        app.jobCategory = job.category;
      }
    }

    // Automatically regenerate poster metadata on every job edit
    const targetUrl = job.applicationUrl || `${getOriginUrl()}/jobs/${job.id}`;
    let poster = db.posters.find((p) => p.jobId === job.id);
    if (poster) {
      poster.targetUrl = targetUrl;
      poster.shareCaption = buildPosterCaption(job, targetUrl);
      poster.version += 1;
      poster.updatedAt = now;
    } else {
      poster = {
        id: `PST-${job.id}`,
        jobId: job.id,
        theme: db.settings.defaultPosterTheme || 'emerald',
        format: db.settings.defaultPosterFormat || 'portrait',
        targetUrl,
        shareCaption: buildPosterCaption(job, targetUrl),
        version: 1,
        generatedAt: now,
        updatedAt: now,
      };
      db.posters.unshift(poster);
    }

    return { job: { ...job }, poster: { ...poster } };
  });
}

export function setJobStatus(adminUserId: string, jobId: string, status: JobStatus): Job {
  return mutateDatabase((db) => {
    const admin = assertAdmin(db, adminUserId);
    const job = db.jobs.find((j) => j.id === jobId);
    if (!job) throw new Error('Job posting not found.');
    const prev = job.status;
    job.status = status;
    job.updatedAt = new Date().toISOString();
    recordAuditLog(db, {
      actorId: admin.id,
      actorName: admin.fullName,
      action: 'job_status_changed',
      targetType: 'job',
      targetId: job.id,
      summary: `Changed "${job.title}" status from ${prev} to ${status}`,
    });
    return { ...job };
  });
}

export function approveJob(adminUserId: string, jobId: string, note?: string): Job {
  return mutateDatabase((db) => {
    const admin = assertAdmin(db, adminUserId);
    const job = db.jobs.find((j) => j.id === jobId);
    if (!job) throw new Error('Job posting not found.');
    job.approvalStatus = 'Approved';
    job.approvalNote = (note || '').trim() || undefined;
    if (job.status === 'Inactive') job.status = 'Active';
    job.updatedAt = new Date().toISOString();
    recordAuditLog(db, {
      actorId: admin.id,
      actorName: admin.fullName,
      action: 'job_status_changed',
      targetType: 'job',
      targetId: job.id,
      summary: `Approved "${job.title}" for publication (${job.status})`,
    });
    return { ...job };
  });
}

export function requestJobChanges(adminUserId: string, jobId: string, note: string): Job {
  const cleaned = note.trim();
  if (!cleaned) throw new Error('Please enter feedback explaining the requested changes.');
  return mutateDatabase((db) => {
    const admin = assertAdmin(db, adminUserId);
    const job = db.jobs.find((j) => j.id === jobId);
    if (!job) throw new Error('Job posting not found.');
    job.approvalStatus = 'Changes Requested';
    job.approvalNote = cleaned;
    job.status = 'Inactive';
    job.updatedAt = new Date().toISOString();
    recordAuditLog(db, {
      actorId: admin.id,
      actorName: admin.fullName,
      action: 'job_status_changed',
      targetType: 'job',
      targetId: job.id,
      summary: `Requested changes on "${job.title}": ${cleaned}`,
    });
    return { ...job };
  });
}

export function importJobsBatch(
  adminUserId: string,
  items: JobInput[],
): { created: Job[]; posters: JobPoster[] } {
  if (items.length === 0) return { created: [], posters: [] };
  for (const item of items) {
    validateJobInput(item);
  }

  return mutateDatabase((db) => {
    const admin = assertAdmin(db, adminUserId);
    const now = new Date().toISOString();
    const existingIds = new Set(db.jobs.map((j) => j.id));
    const created: Job[] = [];
    const posters: JobPoster[] = [];

    for (const input of items) {
      const jobId = generateJobId(existingIds);
      existingIds.add(jobId);

      const job: Job = {
        id: jobId,
        title: input.title.trim(),
        companyName: input.companyName.trim(),
        companyLogoBlobId: input.companyLogoBlobId,
        companyLogoUrl: input.companyLogoUrl?.trim() || '',
        category: input.category,
        jobType: input.jobType,
        description: input.description.trim(),
        requiredSkills: [...input.requiredSkills],
        qualification: input.qualification.trim(),
        experienceRequired: input.experienceRequired,
        salary: input.salary.trim(),
        salaryMinAnnualInr: parseSalaryToAnnualInr(input.salary),
        location: input.location.trim(),
        workMode: input.workMode,
        openings: Math.round(input.openings),
        deadline: input.deadline,
        applicationUrl: input.applicationUrl?.trim() || '',
        additionalInstructions: input.additionalInstructions?.trim() || '',
        status: 'Inactive',
        approvalStatus: 'Pending Review',
        createdBy: adminUserId,
        createdAt: now,
        updatedAt: now,
      };
      db.jobs.unshift(job);
      created.push({ ...job });

      const targetUrl = job.applicationUrl || `${getOriginUrl()}/jobs/${job.id}`;
      const poster: JobPoster = {
        id: `PST-${job.id}`,
        jobId: job.id,
        theme: db.settings.defaultPosterTheme || 'emerald',
        format: db.settings.defaultPosterFormat || 'portrait',
        targetUrl,
        shareCaption: buildPosterCaption(job, targetUrl),
        version: 1,
        generatedAt: now,
        updatedAt: now,
      };
      db.posters.unshift(poster);
      posters.push({ ...poster });

      recordAuditLog(db, {
        actorId: admin.id,
        actorName: admin.fullName,
        action: 'job_created',
        targetType: 'job',
        targetId: job.id,
        summary: `Imported draft "${job.title}" at ${job.companyName} via CSV`,
      });
    }

    return { created, posters };
  });
}

export function cloneJob(adminUserId: string, jobId: string): { job: Job; poster: JobPoster } {
  return mutateDatabase((db) => {
    const admin = assertAdmin(db, adminUserId);
    const source = db.jobs.find((j) => j.id === jobId);
    if (!source) throw new Error('Source job posting not found.');

    const now = new Date().toISOString();
    const existingIds = new Set(db.jobs.map((j) => j.id));
    const newId = generateJobId(existingIds);

    const cloned: Job = {
      ...source,
      id: newId,
      title: `${source.title} (Copy)`,
      requiredSkills: [...source.requiredSkills],
      status: 'Inactive',
      createdBy: adminUserId,
      createdAt: now,
      updatedAt: now,
    };
    db.jobs.unshift(cloned);
    recordAuditLog(db, {
      actorId: admin.id,
      actorName: admin.fullName,
      action: 'job_cloned',
      targetType: 'job',
      targetId: cloned.id,
      summary: `Cloned "${source.title}" (${source.id}) as draft ${cloned.id}`,
    });

    const targetUrl = cloned.applicationUrl || `${getOriginUrl()}/jobs/${cloned.id}`;
    const poster: JobPoster = {
      id: `PST-${cloned.id}`,
      jobId: cloned.id,
      theme: db.settings.defaultPosterTheme || 'emerald',
      format: db.settings.defaultPosterFormat || 'portrait',
      targetUrl,
      shareCaption: buildPosterCaption(cloned, targetUrl),
      version: 1,
      generatedAt: now,
      updatedAt: now,
    };
    db.posters.unshift(poster);

    return { job: { ...cloned }, poster: { ...poster } };
  });
}

export function updateJobApplicationUrl(
  adminUserId: string,
  jobId: string,
  rawUrl: string,
): Job {
  const cleaned = rawUrl.trim();
  if (cleaned && !isValidOptionalUrl(cleaned)) {
    throw new Error('Application URL must start with http:// or https://');
  }
  return mutateDatabase((db) => {
    assertAdmin(db, adminUserId);
    const job = db.jobs.find((j) => j.id === jobId);
    if (!job) throw new Error('Job posting not found.');
    const now = new Date().toISOString();
    job.applicationUrl = cleaned;
    job.updatedAt = now;

    const targetUrl = cleaned || `${getOriginUrl()}/jobs/${job.id}`;
    const poster = db.posters.find((p) => p.jobId === job.id);
    if (poster) {
      poster.targetUrl = targetUrl;
      poster.shareCaption = buildPosterCaption(job, targetUrl);
      poster.version += 1;
      poster.updatedAt = now;
    }
    return { ...job };
  });
}

export function deleteJob(adminUserId: string, jobId: string): void {
  mutateDatabase((db) => {
    const admin = assertAdmin(db, adminUserId);
    const target = db.jobs.find((j) => j.id === jobId);
    if (!target) throw new Error('Job posting not found.');
    db.jobs = db.jobs.filter((j) => j.id !== jobId);
    db.posters = db.posters.filter((p) => p.jobId !== jobId);
    for (const profile of db.profiles) {
      profile.savedJobIds = profile.savedJobIds.filter((id) => id !== jobId);
    }
    recordAuditLog(db, {
      actorId: admin.id,
      actorName: admin.fullName,
      action: 'job_deleted',
      targetType: 'job',
      targetId: target.id,
      summary: `Deleted job "${target.title}" at ${target.companyName}`,
    });
  });
}

export function bulkSetJobStatus(
  adminUserId: string,
  jobIds: string[],
  status: JobStatus,
): number {
  const uniqueIds = new Set(jobIds);
  if (uniqueIds.size === 0) return 0;

  return mutateDatabase((db) => {
    const admin = assertAdmin(db, adminUserId);
    const now = new Date().toISOString();
    let updated = 0;
    for (const job of db.jobs) {
      if (uniqueIds.has(job.id) && job.status !== status) {
        const prev = job.status;
        job.status = status;
        job.updatedAt = now;
        updated++;
        recordAuditLog(db, {
          actorId: admin.id,
          actorName: admin.fullName,
          action: 'job_status_changed',
          targetType: 'job',
          targetId: job.id,
          summary: `Bulk changed "${job.title}" status from ${prev} to ${status}`,
        });
      }
    }
    return updated;
  });
}

export function bulkDeleteJobs(adminUserId: string, jobIds: string[]): number {
  const uniqueIds = new Set(jobIds);
  if (uniqueIds.size === 0) return 0;

  return mutateDatabase((db) => {
    const admin = assertAdmin(db, adminUserId);
    const targets = db.jobs.filter((j) => uniqueIds.has(j.id));
    if (targets.length === 0) return 0;

    db.jobs = db.jobs.filter((j) => !uniqueIds.has(j.id));
    db.posters = db.posters.filter((p) => !uniqueIds.has(p.jobId));
    for (const profile of db.profiles) {
      profile.savedJobIds = profile.savedJobIds.filter((id) => !uniqueIds.has(id));
      if (profile.savedCollections) {
        for (const col of profile.savedCollections) {
          col.jobIds = col.jobIds.filter((id) => !uniqueIds.has(id));
        }
      }
    }
    for (const target of targets) {
      recordAuditLog(db, {
        actorId: admin.id,
        actorName: admin.fullName,
        action: 'job_deleted',
        targetType: 'job',
        targetId: target.id,
        summary: `Bulk deleted job "${target.title}" at ${target.companyName}`,
      });
    }
    return targets.length;
  });
}

export function toggleSaveJob(seekerUserId: string, jobId: string): boolean {
  return mutateDatabase((db) => {
    assertJobSeeker(db, seekerUserId);
    const profile = db.profiles.find((p) => p.userId === seekerUserId);
    if (!profile) throw new Error('Candidate profile not found.');
    const exists = profile.savedJobIds.includes(jobId);
    if (exists) {
      profile.savedJobIds = profile.savedJobIds.filter((id) => id !== jobId);
      if (profile.savedCollections) {
        for (const col of profile.savedCollections) {
          col.jobIds = col.jobIds.filter((id) => id !== jobId);
        }
      }
    } else {
      profile.savedJobIds.push(jobId);
    }
    profile.updatedAt = new Date().toISOString();
    return !exists;
  });
}

export function createSavedCollection(
  seekerUserId: string,
  rawName: string,
): SavedJobCollection {
  const name = rawName.trim();
  if (name.length < 2) throw new Error('Collection name must be at least 2 characters.');

  return mutateDatabase((db) => {
    assertJobSeeker(db, seekerUserId);
    const profile = db.profiles.find((p) => p.userId === seekerUserId);
    if (!profile) throw new Error('Candidate profile not found.');
    const collections = profile.savedCollections ?? (profile.savedCollections = []);
    if (collections.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      throw new Error('A collection with this name already exists.');
    }
    const collection: SavedJobCollection = {
      id: generateEntityId('COL'),
      name,
      jobIds: [],
      createdAt: new Date().toISOString(),
    };
    collections.push(collection);
    profile.updatedAt = collection.createdAt;
    return { ...collection };
  });
}

export function deleteSavedCollection(seekerUserId: string, collectionId: string): void {
  mutateDatabase((db) => {
    assertJobSeeker(db, seekerUserId);
    const profile = db.profiles.find((p) => p.userId === seekerUserId);
    if (!profile || !profile.savedCollections) return;
    profile.savedCollections = profile.savedCollections.filter((c) => c.id !== collectionId);
    profile.updatedAt = new Date().toISOString();
  });
}

export function toggleJobInCollection(
  seekerUserId: string,
  collectionId: string,
  jobId: string,
): boolean {
  return mutateDatabase((db) => {
    assertJobSeeker(db, seekerUserId);
    const profile = db.profiles.find((p) => p.userId === seekerUserId);
    if (!profile) throw new Error('Candidate profile not found.');
    const col = profile.savedCollections?.find((c) => c.id === collectionId);
    if (!col) throw new Error('Collection not found.');
    if (!profile.savedJobIds.includes(jobId)) {
      profile.savedJobIds.push(jobId);
    }
    const exists = col.jobIds.includes(jobId);
    if (exists) {
      col.jobIds = col.jobIds.filter((id) => id !== jobId);
    } else {
      col.jobIds.push(jobId);
    }
    profile.updatedAt = new Date().toISOString();
    return !exists;
  });
}
