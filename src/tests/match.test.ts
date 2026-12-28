import { describe, expect, it } from 'vitest';
import { Job, JobSeekerProfile } from '../types';
import { calculateProfileCompletion, getRecommendedJobs, matchJobToProfile } from '../utils/match';

const baseProfile: JobSeekerProfile = {
  userId: 'usr-1',
  fullName: 'Devika Nair',
  email: 'devika@example.com',
  phone: '+91 90000 11111',
  headline: 'Frontend Engineer',
  qualification: 'B.Tech / B.E.',
  collegeName: 'NIT Surathkal',
  skills: ['React', 'TypeScript', 'Tailwind CSS'],
  experienceLevel: 'Junior (1-3 yrs)',
  experienceYears: 2,
  location: 'Bengaluru, Karnataka',
  preferredCategories: ['Web Development'],
  linkedinUrl: 'https://linkedin.com/in/devika',
  githubUrl: '',
  portfolioUrl: '',
  bio: 'Frontend builder',
  savedJobIds: [],
  preferences: {
    jobAlerts: true,
    applicationUpdates: true,
    deadlineReminders: true,
    newCandidateAlerts: false,
  },
  updatedAt: new Date().toISOString(),
};

const sampleJobs: Job[] = [
  {
    id: 'CC-JOB-1',
    title: 'React UI Engineer',
    companyName: 'A',
    category: 'Web Development',
    jobType: 'Full-Time',
    description: 'Build UI',
    requiredSkills: ['React', 'TypeScript'],
    qualification: 'B.Tech / B.E.',
    experienceRequired: 'Junior (1-3 yrs)',
    salary: '₹12 LPA',
    salaryMinAnnualInr: 1200000,
    location: 'Bengaluru, Karnataka',
    workMode: 'Hybrid',
    openings: 1,
    deadline: '2027-03-01',
    applicationUrl: '',
    additionalInstructions: '',
    status: 'Active',
    createdBy: 'admin',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'CC-JOB-2',
    title: 'Financial Auditor',
    companyName: 'B',
    category: 'Finance',
    jobType: 'Full-Time',
    description: 'Audit books',
    requiredSkills: ['GST', 'Accounting'],
    qualification: 'B.Com / M.Com',
    experienceRequired: 'Senior (5+ yrs)',
    salary: '₹15 LPA',
    salaryMinAnnualInr: 1500000,
    location: 'Delhi',
    workMode: 'On-site',
    openings: 1,
    deadline: '2027-03-01',
    applicationUrl: '',
    additionalInstructions: '',
    status: 'Active',
    createdBy: 'admin',
    createdAt: '2026-12-02T00:00:00Z',
    updatedAt: '2026-12-02T00:00:00Z',
  },
];

describe('matching and profile completion utilities', () => {
  it('returns 0% for null profile and lists missing fields when incomplete', () => {
    expect(calculateProfileCompletion(null).percent).toBe(0);
    const result = calculateProfileCompletion(baseProfile);
    expect(result.percent).toBe(83);
    expect(result.missingFields).toEqual(['Resume (PDF)', 'Profile Photo']);
  });

  it('scores strong matches at 100% and filters weak unrelated roles', () => {
    const perfect = matchJobToProfile(sampleJobs[0], baseProfile);
    expect(perfect.score).toBe(100);
    expect(perfect.matchedSkills).toEqual(['React', 'TypeScript']);

    const recs = getRecommendedJobs(sampleJobs, baseProfile);
    expect(recs).toHaveLength(1);
    expect(recs[0].job.id).toBe('CC-JOB-1');
  });
});
