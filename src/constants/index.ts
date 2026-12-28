import {
  ApplicationStatus,
  ExperienceLevel,
  JobCategory,
  JobStatus,
  JobType,
  PosterFormat,
  PosterTheme,
  WorkMode,
} from '../types';

export const DB_STORAGE_KEY = 'careerconnect_db_v1';
export const SESSION_STORAGE_KEY = 'careerconnect_session_v1';
export const SCHEMA_VERSION = 1;

export const JOB_CATEGORIES: JobCategory[] = [
  'Software Development',
  'Data Analytics',
  'Artificial Intelligence',
  'Machine Learning',
  'Web Development',
  'Digital Marketing',
  'Business Analyst',
  'Human Resources',
  'Finance',
  'Customer Support',
  'Other Jobs',
];

export const JOB_TYPES: JobType[] = [
  'Full-Time',
  'Part-Time',
  'Internship',
  'Work From Home',
  'Contract',
  'Freelance',
];

export const WORK_MODES: WorkMode[] = ['Remote', 'Hybrid', 'On-site'];

export const JOB_STATUSES: JobStatus[] = ['Active', 'Inactive', 'Expired', 'Closed'];

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Pending',
  'Under Review',
  'Shortlisted',
  'Accepted',
  'Rejected',
];

export const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'Fresher (0-1 yrs)',
  'Junior (1-3 yrs)',
  'Mid-Level (3-5 yrs)',
  'Senior (5+ yrs)',
  'Lead (8+ yrs)',
];

export const QUALIFICATIONS = [
  'B.Tech / B.E.',
  'B.Sc',
  'BCA',
  'M.Tech / M.E.',
  'M.Sc',
  'MCA',
  'MBA',
  'BBA',
  'B.Com / M.Com',
  'BA / MA',
  'Diploma',
  'Ph.D',
  'Any Graduate',
];

export const POSTER_THEMES: {
  id: PosterTheme;
  label: string;
  description: string;
  swatch: string;
}[] = [
  {
    id: 'emerald',
    label: 'Emerald Executive',
    description: 'Deep emerald band with warm ivory canvas and terracotta CTA.',
    swatch: '#1B6B4F',
  },
  {
    id: 'charcoal',
    label: 'Charcoal Editorial',
    description: 'High-contrast charcoal card tailored for LinkedIn & dark feeds.',
    swatch: '#1C221F',
  },
  {
    id: 'terracotta',
    label: 'Warm Terracotta',
    description: 'Editorial sand backdrop with bold terracotta recruitment header.',
    swatch: '#C76535',
  },
];

export const POSTER_FORMATS: {
  id: PosterFormat;
  label: string;
  hint: string;
  width: number;
  height: number;
}[] = [
  {
    id: 'portrait',
    label: 'Portrait (4:5)',
    hint: 'Instagram & LinkedIn Feed',
    width: 1080,
    height: 1350,
  },
  {
    id: 'square',
    label: 'Square (1:1)',
    hint: 'Universal Social Post',
    width: 1080,
    height: 1080,
  },
  {
    id: 'story',
    label: 'Story (9:16)',
    hint: 'WhatsApp Status & Stories',
    width: 1080,
    height: 1920,
  },
  {
    id: 'landscape',
    label: 'Landscape (1.9:1)',
    hint: 'Link Share & Banners',
    width: 1200,
    height: 630,
  },
];

/**
 * Local development demo seed credentials.
 * Stored passwords in LocalStorage are ALWAYS salted SHA-256 hashes, never plain text.
 */
export const DEMO_ADMIN_EMAIL = 'admin@careerconnect.local';
export const DEMO_ADMIN_HINT_PW = 'Admin@2026';
export const DEMO_SEEKER_EMAIL = 'ananya.sharma@careerconnect.local';
export const DEMO_SEEKER_HINT_PW = 'Seeker@2026';

export const MAX_RESUME_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024; // 1.5 MB
