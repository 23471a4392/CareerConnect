import { EXPERIENCE_LEVELS } from '../constants';
import { Job, JobMatchResult, JobSeekerProfile } from '../types';

export interface ProfileCompletionResult {
  percent: number;
  completedCount: number;
  totalCount: number;
  missingFields: string[];
}

export function calculateProfileCompletion(profile: JobSeekerProfile | null): ProfileCompletionResult {
  if (!profile) {
    return {
      percent: 0,
      completedCount: 0,
      totalCount: 12,
      missingFields: ['Profile not created'],
    };
  }

  const checks: { label: string; done: boolean }[] = [
    { label: 'Full Name', done: Boolean(profile.fullName.trim()) },
    { label: 'Phone Number', done: Boolean(profile.phone.trim()) },
    { label: 'Headline / Bio', done: Boolean(profile.headline.trim() || profile.bio.trim()) },
    { label: 'Qualification', done: Boolean(profile.qualification.trim()) },
    { label: 'College / University', done: Boolean(profile.collegeName.trim()) },
    { label: 'Skills (at least 2)', done: profile.skills.length >= 2 },
    { label: 'Experience Level', done: Boolean(profile.experienceLevel) },
    { label: 'Location', done: Boolean(profile.location.trim()) },
    { label: 'Preferred Categories', done: profile.preferredCategories.length > 0 },
    { label: 'Resume (PDF)', done: Boolean(profile.resume?.blobId) },
    { label: 'Profile Photo', done: Boolean(profile.photoBlobId || profile.photoUrl) },
    {
      label: 'LinkedIn / GitHub / Portfolio',
      done: Boolean(
        profile.linkedinUrl.trim() || profile.githubUrl.trim() || profile.portfolioUrl.trim(),
      ),
    },
  ];

  const completedCount = checks.filter((c) => c.done).length;
  const missingFields = checks.filter((c) => !c.done).map((c) => c.label);
  return {
    percent: Math.round((completedCount / checks.length) * 100),
    completedCount,
    totalCount: checks.length,
    missingFields,
  };
}

export function matchJobToProfile(job: Job, profile: JobSeekerProfile): JobMatchResult {
  let score = 0;
  const reasons: string[] = [];

  // Category alignment (40 pts)
  if (profile.preferredCategories.includes(job.category)) {
    score += 40;
    reasons.push(`Matches preferred category (${job.category})`);
  }

  // Skills overlap (40 pts)
  const seekerSkills = new Set(profile.skills.map((s) => s.toLowerCase().trim()));
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const skill of job.requiredSkills) {
    const normalized = skill.toLowerCase().trim();
    const isMatch =
      seekerSkills.has(normalized) ||
      Array.from(seekerSkills).some(
        (cand) => cand.includes(normalized) || normalized.includes(cand),
      );
    if (isMatch) matchedSkills.push(skill);
    else missingSkills.push(skill);
  }

  if (job.requiredSkills.length > 0) {
    const ratio = matchedSkills.length / job.requiredSkills.length;
    score += Math.round(ratio * 40);
    if (matchedSkills.length > 0) {
      reasons.push(`${matchedSkills.length}/${job.requiredSkills.length} required skills match`);
    }
  } else {
    score += 20;
  }

  // Experience fit (10 pts)
  const seekerIdx = EXPERIENCE_LEVELS.indexOf(profile.experienceLevel);
  const jobIdx = EXPERIENCE_LEVELS.indexOf(job.experienceRequired);
  if (seekerIdx >= 0 && jobIdx >= 0) {
    const diff = Math.abs(seekerIdx - jobIdx);
    if (diff === 0) {
      score += 10;
      reasons.push('Exact experience level fit');
    } else if (diff === 1) {
      score += 6;
      reasons.push('Close experience fit');
    }
  }

  // Location / Remote fit (10 pts)
  const jobLoc = job.location.toLowerCase();
  const seekerLoc = profile.location.toLowerCase();
  if (job.workMode === 'Remote' || job.jobType === 'Work From Home') {
    score += 10;
    reasons.push('Remote-friendly role');
  } else if (
    seekerLoc &&
    (jobLoc.includes(seekerLoc.split(',')[0].trim()) ||
      seekerLoc.includes(jobLoc.split(',')[0].trim()))
  ) {
    score += 10;
    reasons.push(`Located near ${profile.location}`);
  }

  return {
    job,
    score: Math.min(100, Math.max(0, score)),
    reasons,
    matchedSkills,
    missingSkills,
  };
}

export function getRecommendedJobs(jobs: Job[], profile: JobSeekerProfile): JobMatchResult[] {
  return jobs
    .filter((job) => job.status === 'Active')
    .map((job) => matchJobToProfile(job, profile))
    .filter((m) => m.score >= 25)
    .sort((a, b) => b.score - a.score || b.job.createdAt.localeCompare(a.job.createdAt));
}
